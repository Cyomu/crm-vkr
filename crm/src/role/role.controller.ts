import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guard/auth.guard';
import { userRoleType } from '../common/enum';

@Controller('role')
export class RoleController {
  @Get('list')
  @UseGuards(JwtAuthGuard)
  getRoleList(): { data: string[] } {
    const data = Object.values(userRoleType).filter(
      (r) => r !== userRoleType.ADMIN && r !== userRoleType.USER,
    );
    return { data };
  }
}
