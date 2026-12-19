import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { ServiceAuthGuard, SERVICE_AUTH_HEADER } from './service-auth.guard';

describe('ServiceAuthGuard', () => {
  const createContext = (headers: Record<string, string | undefined>): ExecutionContext =>
    ({
      getHandler: () => jest.fn(),
      getClass: () => class TestController {},
      switchToHttp: () => ({
        getRequest: () => ({ headers }),
      }),
    }) as unknown as ExecutionContext;

  it('allows public routes without a secret header', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(true) } as unknown as Reflector;
    const configService = { get: jest.fn() } as unknown as ConfigService;
    const guard = new ServiceAuthGuard(reflector, configService);

    expect(guard.canActivate(createContext({}))).toBe(true);
  });

  it('allows requests with matching secret', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(false) } as unknown as Reflector;
    const configService = { get: jest.fn().mockReturnValue('super-secret') } as unknown as ConfigService;
    const guard = new ServiceAuthGuard(reflector, configService);

    expect(guard.canActivate(createContext({ [SERVICE_AUTH_HEADER]: 'super-secret' }))).toBe(true);
  });

  it('rejects requests with missing or wrong secret', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(false) } as unknown as Reflector;
    const configService = { get: jest.fn().mockReturnValue('super-secret') } as unknown as ConfigService;
    const guard = new ServiceAuthGuard(reflector, configService);

    expect(() => guard.canActivate(createContext({}))).toThrow(UnauthorizedException);
    expect(() => guard.canActivate(createContext({ [SERVICE_AUTH_HEADER]: 'wrong' }))).toThrow(
      UnauthorizedException,
    );
  });
});
