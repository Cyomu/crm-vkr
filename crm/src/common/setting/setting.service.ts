import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class SettingService {
  constructor(private readonly prisma: PrismaService) {
  }
  async getPermission(companyId: string, userId: string) {
    const permission = await this.prisma.company.findUnique({
      where: {
        id: companyId,
        members: {
          some: {
            userId: userId,
          },
        },
      },
    });
    if (!permission) {
      throw new HttpException('Permission not found', HttpStatus.FORBIDDEN);
    }
  }
}
