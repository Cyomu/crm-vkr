import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { userRoleType } from '../common/enum';

@Injectable()
export class RoleService {
  constructor(private readonly prisma: PrismaService) {}

  async createRoleByCreateCompany(companyId: string, userId: string) {
    await this.prisma.userRole.create({
      data: {
        userId: userId,
        companyId: companyId,
        roleType: userRoleType.ADMIN,
      },
    });
  }

  async createRoleByCreateProject(
    companyId: string,
    projectId: string,
    userId: string,
  ) {
    await this.prisma.userRole.create({
      data: {
        userId: userId,
        companyId: companyId,
        projectId: projectId,
        roleType: userRoleType.MANAGER,
      },
    });
  }

  async createRoleByConnectCompany(companyId: string, userId: string) {
    await this.prisma.userRole.create({
      data: {
        userId: userId,
        companyId: companyId,
        roleType: userRoleType.USER,
      },
    });
  }

  async createRoleForProjectMember(
    companyId: string,
    projectId: string,
    userId: string,
    roleType: string,
  ) {
    await this.prisma.userRole.create({
      data: {
        userId,
        companyId,
        projectId,
        roleType,
      },
    });
  }

  async deleteRoleForProjectMember(
    companyId: string,
    projectId: string,
    userId: string,
  ) {
    await this.prisma.userRole.deleteMany({
      where: {
        userId,
        companyId,
        projectId,
      },
    });
  }

  async deleteAllRolesInCompany(companyId: string, userId: string) {
    await this.prisma.userRole.deleteMany({
      where: { companyId, userId },
    });
  }
}
