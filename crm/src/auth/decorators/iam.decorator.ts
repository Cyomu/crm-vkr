import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const IAM = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user as { userId: string; email?: string } | undefined;
    return user?.userId ?? '';
  },
);
