import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProfileController } from './profile.controller';
import { ProfileService } from './profile.service';
import { Profile, ProfileSchema } from './schema/profile.schema';
import { AuditLog, AuditLogSchema } from 'src/comman/auditlog/schema/auditlog.schema';
import { AuditLogService } from 'src/comman/auditlog/auditlog.service';
import { Role, RoleSchema } from '../schams/role.schema';
import { EmailService } from '../email/email.service';
import { NotificationService } from '../notifications/notification.service';
import { Permission, PermissionSchema } from '../schams/permission.schema';
import { User, UserSchema } from '../schams/user.schema';
import { PermissionGuard } from '../guards/permission.guard';
import { NotificationSchema } from '../notifications/schema/notification.schema';


@Module({
    imports: [
        MongooseModule.forFeature([
            { name: User.name, schema: UserSchema },
            { name: Role.name, schema: RoleSchema },
            { name: AuditLog.name, schema: AuditLogSchema },
            { name: Profile.name, schema: ProfileSchema },
            { name: Notification.name, schema: NotificationSchema },
            { name: Permissions.name, schema: PermissionSchema },
        ])
    ],
    controllers: [ProfileController,],
    providers: [ProfileService, AuditLogService, EmailService, NotificationService, PermissionGuard],
    exports: [ProfileService],
})
export class ProfileModule { }