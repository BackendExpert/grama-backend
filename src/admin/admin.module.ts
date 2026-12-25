import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { User, UserSchema } from 'src/comman/schams/user.schema';
import { Role, RoleSchema } from 'src/comman/schams/role.schema';
import { AuditLog, AuditLogSchema } from 'src/comman/auditlog/schema/auditlog.schema';
import { Permission, PermissionSchema } from 'src/comman/schams/permission.schema';
import { AuditLogService } from 'src/comman/auditlog/auditlog.service';
import { NotificationService } from 'src/comman/notifications/notification.service';
import { EmailService } from 'src/comman/email/email.service';



@Module({
    imports: [
        MongooseModule.forFeature([
            { name: User.name, schema: UserSchema },
            { name: Role.name, schema: RoleSchema },
            { name: AuditLog.name, schema: AuditLogSchema },
            { name: Permission.name, schema: PermissionSchema },
        ]),
    ],
    controllers: [AdminController],
    providers: [AdminService, AuditLogService, NotificationService, EmailService ],
    exports: [AdminService],
})
export class AdminModule { }