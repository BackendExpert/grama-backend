
import {
    Controller,
    Get,
    Param,
    Patch,
    UseGuards,
} from "@nestjs/common";

import { NotificationService } from "./notification.service";

import type { AuthenticatedUser } from "../interfaces/authenticated-user.interface";
import { Permissions } from "../decorator/permission.decorator";
import { ParseObjectIdPipe } from "../pipes/parse-object-id.pipe";
import { JwtAuthGuard } from "../guards/jwt-auth.guard";
import { PermissionGuard } from "../guards/permission.guard";
import { CurrentUser } from "../decorator/current-user.decorator";

@Controller('api/v1/notifications')
export class NotificationController {
    constructor(
        private readonly notificationService: NotificationService
    ) { }

    @Get('/fetch-notifications')
    @UseGuards(JwtAuthGuard, PermissionGuard)
    @Permissions('notification.read')
    async fetchNotifications(
        @CurrentUser() user: AuthenticatedUser
    ) {
        return this.notificationService.FetchNotifications(user);
    }

    @Patch('/read-notifications/:id')
    @UseGuards(JwtAuthGuard, PermissionGuard)
    @Permissions('notification.update')
    async ReadNotfications(
        @CurrentUser() user: AuthenticatedUser,
        @Param('id', ParseObjectIdPipe) notificationID: string
    ) {
        return this.notificationService.ReadNotification(user, notificationID);
    }
}
