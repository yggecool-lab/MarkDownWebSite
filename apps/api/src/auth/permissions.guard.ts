import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../common/public.decorator';
import { PERMISSIONS_KEY } from '../common/permissions.decorator';
import type { CurrentUserPayload } from '../common/current-user.decorator';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }
    const required = this.reflector.getAllAndMerge<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length) {
      return true;
    }
    const request = context.switchToHttp().getRequest<{ user?: CurrentUserPayload }>();
    const permissions = new Set(request.user?.permissions ?? []);
    const hasSuper = request.user?.roles?.includes('super_admin');
    if (hasSuper || required.every((permission) => permissions.has(permission))) {
      return true;
    }
    throw new ForbiddenException('Permission denied');
  }
}
