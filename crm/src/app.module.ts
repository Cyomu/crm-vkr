import { Module } from '@nestjs/common';
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { ConfigModule } from '@nestjs/config';
import { CompanyModule } from './company/company.module';
import { ProjectModule } from './project/project.module';
import { RoleModule } from './role/role.module';
import { SettingModule } from './common/setting/setting.module';
import { TaskModule } from './task/task.module';

@Module({
  imports: [
    PrismaModule,
    UserModule,
    AuthModule,
    ConfigModule.forRoot({ isGlobal: true }),
    CompanyModule,
    ProjectModule,
    RoleModule,
    SettingModule,
    TaskModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
