import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { NotificationsService } from './notifications.service';
import { Notification, NotificationType } from './schemas/notification.schema';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let mockModel: {
    create: jest.Mock;
    find: jest.Mock;
    countDocuments: jest.Mock;
    findById: jest.Mock;
    findByIdAndUpdate: jest.Mock;
    findByIdAndDelete: jest.Mock;
  };

  beforeEach(async () => {
    mockModel = {
      create: jest.fn(),
      find: jest.fn(),
      countDocuments: jest.fn(),
      findById: jest.fn(),
      findByIdAndUpdate: jest.fn(),
      findByIdAndDelete: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        {
          provide: getModelToken(Notification.name),
          useValue: mockModel,
        },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
  });

  it('creates a notification with default unread state', async () => {
    const doc = {
      _id: new Types.ObjectId(),
      title: 'Welcome',
      message: 'Hello world',
      type: NotificationType.INFO,
      recipientId: 'user-123',
      isRead: false,
    };

    mockModel.create.mockResolvedValue({
      toObject: () => doc,
    });

    const result = await service.create({
      title: 'Welcome',
      message: 'Hello world',
      recipientId: 'user-123',
    });

    expect(mockModel.create).toHaveBeenCalledWith({
      title: 'Welcome',
      message: 'Hello world',
      type: 'info',
      recipientId: 'user-123',
      isRead: false,
    });
    expect(result).toEqual(doc);
  });

  it('returns paginated notifications', async () => {
    const items = [
      {
        title: 'Notice 1',
        message: 'Message 1',
        type: NotificationType.SUCCESS,
        recipientId: 'all',
        isRead: false,
      },
    ];

    const execMock = jest.fn().mockResolvedValue(items);
    const leanMock = jest.fn().mockReturnValue({ exec: execMock });
    const limitMock = jest.fn().mockReturnValue({ lean: leanMock });
    const skipMock = jest.fn().mockReturnValue({ limit: limitMock });
    const sortMock = jest.fn().mockReturnValue({ skip: skipMock });
    mockModel.find.mockReturnValue({ sort: sortMock });
    mockModel.countDocuments.mockReturnValue({ exec: jest.fn().mockResolvedValue(1) });

    const result = await service.findAll({
      recipientId: 'user-123',
      includeBroadcast: true,
      page: 1,
      limit: 10,
    });

    expect(mockModel.find).toHaveBeenCalledWith({
      recipientId: { $in: ['user-123', 'all'] },
    });
    expect(result).toEqual({
      items,
      meta: {
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
    });
  });

  it('marks an existing notification as read', async () => {
    const id = new Types.ObjectId().toHexString();
    const updated = { _id: id, title: 'Alert', isRead: true };
    mockModel.findByIdAndUpdate.mockReturnValue({
      lean: () => ({ exec: jest.fn().mockResolvedValue(updated) }),
    });

    const result = await service.markAsRead(id);
    expect(result).toEqual(updated);
    expect(mockModel.findByIdAndUpdate).toHaveBeenCalledWith(
      id,
      { $set: { isRead: true } },
      { new: true },
    );
  });

  it('throws BadRequestException for invalid notification ID', async () => {
    await expect(service.markAsRead('not-a-valid-id')).rejects.toThrow(BadRequestException);
  });

  it('throws NotFoundException when notification does not exist', async () => {
    const id = new Types.ObjectId().toHexString();
    mockModel.findById.mockReturnValue({
      lean: () => ({ exec: jest.fn().mockResolvedValue(null) }),
    });

    await expect(service.findOne(id)).rejects.toThrow(NotFoundException);
  });
});
