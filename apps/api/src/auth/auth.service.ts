import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import * as argon2 from 'argon2';
import { randomBytes, randomUUID } from 'node:crypto';
import { addDays, addMinutes } from '../common/time';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import type {
  ChangePasswordDto,
  ForgotPasswordDto,
  LoginDto,
  RefreshDto,
  RegisterDto,
  ResetPasswordDto,
} from './dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
    @InjectQueue('mail') private readonly mailQueue: Queue,
  ) {}

  async register(dto: RegisterDto) {
    const enableRegister = (this.config.get<string>('ENABLE_REGISTER') ?? 'true') === 'true';
    if (!enableRegister) {
      throw new BadRequestException('Registration is disabled');
    }
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) {
      throw new BadRequestException('Email already registered');
    }
    const studentRole = await this.prisma.role.findUniqueOrThrow({ where: { code: 'student' } });
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        name: dto.name,
        passwordHash: await argon2.hash(dto.password),
        roles: { create: { roleId: studentRole.id } },
      },
    });
    await this.audit.write({
      actorId: user.id,
      actorEmail: user.email,
      action: 'auth.register',
      targetType: 'User',
      targetId: user.id,
    });
    return this.buildProfile(user.id);
  }

  async login(dto: LoginDto, meta: { ip?: string; userAgent?: string }) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: {
        roles: {
          include: { role: { include: { permissions: { include: { permission: true } } } } },
        },
      },
    });
    if (
      !user ||
      user.status !== 'ACTIVE' ||
      !(await argon2.verify(user.passwordHash, dto.password))
    ) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const session = await this.prisma.session.create({
      data: { userId: user.id, device: dto.device, ip: meta.ip, userAgent: meta.userAgent },
    });
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    const tokens = await this.issueTokens(user.id, session.id);
    await this.audit.write({
      actorId: user.id,
      actorEmail: user.email,
      action: 'auth.login',
      targetType: 'Session',
      targetId: session.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return { user: await this.profileFromIncluded(user), ...tokens };
  }

  async refresh(dto: RefreshDto) {
    let payload: { sub: string; tokenId: string; familyId: string; sessionId?: string };
    try {
      payload = await this.jwt.verifyAsync(dto.refreshToken, {
        secret: this.config.get<string>('JWT_REFRESH_SECRET') ?? 'dev-refresh-secret',
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
    const stored = await this.prisma.refreshToken.findUnique({
      where: { id: payload.tokenId },
      include: {
        user: { select: { status: true, deletedAt: true } },
        session: { select: { revokedAt: true } },
      },
    });
    if (!stored || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token expired or revoked');
    }
    if (stored.revokedAt) {
      await this.prisma.refreshToken.updateMany({
        where: { familyId: payload.familyId },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Refresh token reuse detected');
    }
    if (stored.user.status !== 'ACTIVE' || stored.user.deletedAt || stored.session?.revokedAt) {
      await this.prisma.refreshToken.updateMany({
        where: { familyId: payload.familyId },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('User or session is disabled');
    }
    const matches = await argon2.verify(stored.tokenHash, dto.refreshToken);
    if (!matches) {
      await this.prisma.refreshToken.updateMany({
        where: { familyId: payload.familyId },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Refresh token reuse detected');
    }
    const tokens = await this.issueTokens(payload.sub, payload.sessionId, payload.familyId);
    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date(), replacedByTokenId: tokens.refreshTokenId },
    });
    return tokens;
  }

  async logout(userId: string, refreshToken?: string) {
    if (refreshToken) {
      try {
        const payload = await this.jwt.verifyAsync<{ tokenId: string }>(refreshToken, {
          secret: this.config.get<string>('JWT_REFRESH_SECRET') ?? 'dev-refresh-secret',
        });
        await this.prisma.refreshToken.updateMany({
          where: { id: payload.tokenId, userId },
          data: { revokedAt: new Date() },
        });
      } catch {
        return { ok: true };
      }
    } else {
      await this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    return { ok: true };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!(await argon2.verify(user.passwordHash, dto.oldPassword))) {
      throw new UnauthorizedException('Old password is incorrect');
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: await argon2.hash(dto.newPassword) },
    });
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await this.audit.write({
      actorId: user.id,
      actorEmail: user.email,
      action: 'auth.change_password',
      targetType: 'User',
      targetId: user.id,
    });
    return { ok: true };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) {
      return { ok: true };
    }
    const raw = randomBytes(32).toString('hex');
    await this.prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: await argon2.hash(raw),
        expiresAt: addMinutes(new Date(), 30),
      },
    });
    await this.mailQueue.add('password-reset', { email: user.email, token: raw });
    return { ok: true, devToken: raw };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const tokens = await this.prisma.passwordResetToken.findMany({
      where: { usedAt: null, expiresAt: { gt: new Date() } },
      include: { user: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    let token = tokens[0];
    for (const item of tokens) {
      if (await argon2.verify(item.tokenHash, dto.token)) {
        token = item;
        break;
      }
    }
    if (!token || !(await argon2.verify(token.tokenHash, dto.token))) {
      throw new BadRequestException('Invalid reset token');
    }
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: token.userId },
        data: { passwordHash: await argon2.hash(dto.newPassword) },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: token.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId: token.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
    return { ok: true };
  }

  async buildProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        roles: {
          include: { role: { include: { permissions: { include: { permission: true } } } } },
        },
      },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (user.status !== 'ACTIVE' || user.deletedAt) {
      throw new UnauthorizedException('User is disabled or deleted');
    }
    return this.profileFromIncluded(user);
  }

  private async issueTokens(userId: string, sessionId?: string, familyId: string = randomUUID()) {
    const profile = await this.buildProfile(userId);
    const accessToken = await this.jwt.signAsync(
      {
        sub: profile.id,
        email: profile.email,
        roles: profile.roles,
        permissions: profile.permissions,
        sessionId,
      },
      {
        secret: this.config.get<string>('JWT_ACCESS_SECRET') ?? 'dev-access-secret',
        expiresIn: this.config.get<string>('JWT_ACCESS_EXPIRES_IN') ?? '15m',
      },
    );
    const refresh = await this.prisma.refreshToken.create({
      data: {
        userId,
        sessionId,
        familyId,
        tokenHash: 'pending',
        expiresAt: addDays(new Date(), 7),
      },
    });
    const refreshToken = await this.jwt.signAsync(
      { sub: userId, tokenId: refresh.id, familyId, sessionId },
      {
        secret: this.config.get<string>('JWT_REFRESH_SECRET') ?? 'dev-refresh-secret',
        expiresIn: this.config.get<string>('JWT_REFRESH_EXPIRES_IN') ?? '7d',
      },
    );
    await this.prisma.refreshToken.update({
      where: { id: refresh.id },
      data: { tokenHash: await argon2.hash(refreshToken) },
    });
    return { accessToken, refreshToken, refreshTokenId: refresh.id };
  }

  private profileFromIncluded(user: {
    id: string;
    email: string;
    name: string;
    xp: number;
    level: number;
    points: number;
    roles: Array<{ role: { code: string; permissions: Array<{ permission: { code: string } }> } }>;
  }) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      xp: user.xp,
      level: user.level,
      points: user.points,
      roles: user.roles.map((item) => item.role.code),
      permissions: user.roles.flatMap((item) =>
        item.role.permissions.map((rp) => rp.permission.code),
      ),
    };
  }
}
