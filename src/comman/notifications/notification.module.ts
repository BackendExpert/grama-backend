import { Global, Module } from "@nestjs/common";
import { NotificationService } from "./notification.service";
import { NotificationController } from "./notification.controller";
import { MongooseModule } from "@nestjs/mongoose";
import { Notification, NotificationSchema } from "./schema/notification.schema";
import { Role, RoleSchema } from "../schams/role.schema";
import { User, UserSchema } from "../schams/user.schema";
import { PermissionGuard } from "../guards/permission.guard";
import { Permission, PermissionSchema } from "../schams/permission.schema";

@Global()
@Module({
    imports: [
        MongooseModule.forFeature([
            { name: Permission.name, schema: PermissionSchema },
            { name: Notification.name, schema: NotificationSchema },
            { name: User.name, schema: UserSchema },
            { name: Role.name, schema: RoleSchema },
        ]),
    ],
    controllers: [NotificationController],
    providers: [NotificationService, PermissionGuard],
    exports: [NotificationService]
})

export class NotificationModule { }