import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { ConnectToCompanyDto } from './dto/connect-to-company.dto';
import {
  PaginationMeta,
  PaginationQueryDto,
  toPrismaPagination,
} from '../common/pagination/paginate-dto';
import { RoleService } from '../role/role.service';

@Injectable()
export class CompanyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly roleService: RoleService,
  ) {}

  async createCompany(userId: string, createCompanyDto: CreateCompanyDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      throw new UnauthorizedException('Пользователь не найден');
    }

    const company = await this.prisma.company.create({
      data: {
        name: createCompanyDto.name,
        inviteCode: String(Math.floor(100000 + Math.random() * 900000)),
        members: {
          create: {
            user: { connect: { id: userId } },
            isOwner: true,
          },
        },
      },
    });

    await this.roleService.createRoleByCreateCompany(company.id, userId);
    return company;
  }

  async getCompanyById(userId: string, id: string) {
    const permission = await this.prisma.companyMember.findFirst({
      where: {
        companyId: id,
        userId: userId,
      },
    });

    if (!permission) {
      throw new ForbiddenException();
    }

    return this.prisma.company.findFirst({
      where: {
        id: id,
      },
    });
  }

  async getMyCompanyList(
    userId: string,
    pagination: PaginationQueryDto,
  ): Promise<{ data: unknown[]; meta: PaginationMeta }> {
    const { skip, take, page, limit } = toPrismaPagination(pagination);

    const where = {
      members: {
        some: { userId },
      },
    };

    const [data, total] = await Promise.all([
      this.prisma.company.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.company.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);
    const meta: PaginationMeta = {
      total,
      page,
      limit,
      totalPages,
    };

    return { data, meta };
  }

  async getCompanyMemberList(
    companyId: string,
    userId: string,
    pagination: PaginationQueryDto,
  ): Promise<{ data: unknown[]; meta: PaginationMeta }> {
    const { skip, take, page, limit } = toPrismaPagination(pagination);
    const where = { companyId };

    const [members, total] = await Promise.all([
      this.prisma.companyMember.findMany({
        where,
        select: { userId: true },
        orderBy: { joinedAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.companyMember.count({ where }),
    ]);

    const userIds = members.map((m) => m.userId);
    if (userIds.length === 0) {
      const meta: PaginationMeta = {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
      return { data: [], meta };
    }

    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds } },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const userById = new Map(users.map((u) => [u.id, u]));
    let data = userIds.map((id) => userById.get(id)).filter(Boolean);

    const requesterIndex = data.findIndex(
      (u) => (u as { id: string }).id === userId,
    );
    if (requesterIndex > 0) {
      const [requester] = data.splice(requesterIndex, 1);
      data = [requester, ...data];
    }

    const totalPages = Math.ceil(total / limit);
    const meta: PaginationMeta = {
      total,
      page,
      limit,
      totalPages,
    };

    return { data, meta };
  }

  async connectToCompany(
    userId: string,
    connectToCompanyDto: ConnectToCompanyDto,
  ) {
    const company = await this.prisma.company.findFirst({
      where: {
        inviteCode: connectToCompanyDto.invite_code,
      },
    });
    if (!company) {
      throw new NotFoundException();
    }

    const existUser = await this.prisma.companyMember.findFirst({
      where: {
        userId: userId,
        companyId: company.id,
      },
    });

    if (existUser) {
      throw new BadRequestException();
    }

    await this.roleService.createRoleByConnectCompany(company.id, userId);
    return this.prisma.company.update({
      data: {
        members: {
          create: {
            userId: userId,
          },
        },
      },
      where: {
        id: company.id,
      },
    });
  }

  async disconnectFromCompany(userId: string, id: string) {
    const company = await this.prisma.company.findFirst({
      where: { id: id },
    });
    if (!company) {
      throw new NotFoundException();
    }
    const isOwner = await this.prisma.companyMember.findFirst({
      where: {
        userId: userId,
        companyId: id,
        isOwner: true,
      },
    });

    if (isOwner) {
      throw new BadRequestException();
    }
    await this.roleService.deleteAllRolesInCompany(company.id, userId);
    await this.prisma.companyMember.delete({
      where: {
        companyId_userId: {
          companyId: company.id,
          userId,
        },
      },
    });
  }
}
