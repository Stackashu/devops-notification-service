import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, isValidObjectId } from 'mongoose';
import { Notification, NotificationDocument } from './schemas/notification.schema';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { QueryNotificationsDto } from './dto/query-notifications.dto';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectModel(Notification.name)
    private readonly notificationModel: Model<NotificationDocument>,
  ) {}

  async create(dto: CreateNotificationDto): Promise<Notification> {
    const created = await this.notificationModel.create({
      title: dto.title,
      message: dto.message,
      type: dto.type ?? 'info',
      recipientId: dto.recipientId,
      isRead: false,
    });
    return created.toObject();
  }

  async findAll(query: QueryNotificationsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const filter: FilterQuery<NotificationDocument> = {};

    if (query.recipientId) {
      if (query.includeBroadcast) {
        filter.recipientId = { $in: [query.recipientId, 'all'] };
      } else {
        filter.recipientId = query.recipientId;
      }
    }

    if (typeof query.isRead === 'boolean') {
      filter.isRead = query.isRead;
    }

    if (query.type) {
      filter.type = query.type;
    }

    const [items, total] = await Promise.all([
      this.notificationModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.notificationModel.countDocuments(filter).exec(),
    ]);

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async findOne(id: string): Promise<Notification> {
    if (!isValidObjectId(id)) {
      throw new BadRequestException('Invalid notification ID format');
    }

    const notification = await this.notificationModel.findById(id).lean().exec();
    if (!notification) {
      throw new NotFoundException(`Notification with ID "${id}" not found`);
    }
    return notification;
  }

  async markAsRead(id: string): Promise<Notification> {
    if (!isValidObjectId(id)) {
      throw new BadRequestException('Invalid notification ID format');
    }

    const updated = await this.notificationModel
      .findByIdAndUpdate(id, { $set: { isRead: true } }, { new: true })
      .lean()
      .exec();

    if (!updated) {
      throw new NotFoundException(`Notification with ID "${id}" not found`);
    }
    return updated;
  }

  async remove(id: string): Promise<{ deleted: true; id: string }> {
    if (!isValidObjectId(id)) {
      throw new BadRequestException('Invalid notification ID format');
    }

    const deleted = await this.notificationModel.findByIdAndDelete(id).lean().exec();
    if (!deleted) {
      throw new NotFoundException(`Notification with ID "${id}" not found`);
    }
    return { deleted: true, id };
  }
}
