import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { timingSafeEqual } from 'crypto';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

export const SERVICE_AUTH_HEADER = 'x-service-auth-secret';

@Injectable()
export class ServiceAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly configService: ConfigService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const providedHeader = request.headers[SERVICE_AUTH_HEADER];
    const providedSecret = Array.isArray(providedHeader) ? providedHeader[0] : providedHeader;
    const expectedSecret = this.configService.get<string>('SERVICE_AUTH_SECRET');

    if (!expectedSecret) {
      throw new UnauthorizedException('Service authentication is not configured');
    }

    if (!providedSecret) {
      throw new UnauthorizedException('Missing service authentication header');
    }

    const providedBuffer = Buffer.from(providedSecret, 'utf8');
    const expectedBuffer = Buffer.from(expectedSecret, 'utf8');

    if (
      providedBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(providedBuffer, expectedBuffer)
    ) {
      throw new UnauthorizedException('Invalid service authentication secret');
    }

    return true;
  }
}
