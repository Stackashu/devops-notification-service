import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { HealthController } from '../src/health/health.controller';
import { NotificationsController } from '../src/notifications/notifications.controller';
import { NotificationsService } from '../src/notifications/notifications.service';
import { Notification } from '../src/notifications/schemas/notification.schema';
import { ServiceAuthGuard } from '../src/common/guards/service-auth.guard';

describe('Notification Service HTTP (e2e with mocked DB)', () => {
  let app: INestApplication;
  const testSecret = 'test-service-secret';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [
            () => ({
              NODE_ENV: 'test',
              PORT: 5001,
              SERVICE_AUTH_SECRET: testSecret,
            }),
          ],
        }),
      ],
      controllers: [HealthController, NotificationsController],
      providers: [
        NotificationsService,
        {
          provide: getConnectionToken(),
          useValue: { readyState: 1 },
        },
        {
          provide: getModelToken(Notification.name),
          useValue: {
            create: jest.fn().mockImplementation((payload) => ({
              toObject: () => ({ _id: '507f1f77bcf86cd799439011', ...payload }),
            })),
            find: jest.fn().mockReturnValue({
              sort: () => ({
                skip: () => ({
                  limit: () => ({
                    lean: () => ({ exec: jest.fn().mockResolvedValue([]) }),
                  }),
                }),
              }),
            }),
            countDocuments: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue(0) }),
          },
        },
        {
          provide: APP_GUARD,
          useClass: ServiceAuthGuard,
        },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api', { exclude: ['health'] });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health is publicly accessible', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect((res) => {
        expect(res.body.status).toBe('ok');
        expect(res.body.service).toBe('notification-service');
      });
  });

  it('GET /api/notifications rejects missing service auth header', () => {
    return request(app.getHttpServer()).get('/api/notifications').expect(401);
  });

  it('POST /api/notifications creates a notification with valid service secret', () => {
    return request(app.getHttpServer())
      .post('/api/notifications')
      .set('x-service-auth-secret', testSecret)
      .send({
        title: 'System Notice',
        message: 'Deployment window starts at 22:00 UTC',
        type: 'info',
        recipientId: 'all',
      })
      .expect(201)
      .expect((res) => {
        expect(res.body.title).toBe('System Notice');
        expect(res.body.isRead).toBe(false);
      });
  });
});
