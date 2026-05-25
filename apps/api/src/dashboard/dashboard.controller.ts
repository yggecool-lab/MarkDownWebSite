import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/current-user.decorator';
import { Permissions } from '../common/permissions.decorator';
import { DashboardService } from './dashboard.service';

@ApiBearerAuth()
@ApiTags('Dashboard')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('me')
  me(@CurrentUser() user: { sub: string }) {
    return this.dashboard.me(user.sub);
  }

  @Permissions('dashboard:admin')
  @Get('admin')
  admin() {
    return this.dashboard.admin();
  }
}
