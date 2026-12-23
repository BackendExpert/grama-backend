import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuditLog, AuditLogSchema } from './schema/auditlog.schema';
import { AuditLogService } from './auditlog.service';
import { User, UserSchema } from '../schams/user.schema';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: AuditLog.name, schema: AuditLogSchema, },
            { name: User.name, schema: UserSchema },
        ]),
    ],
    providers: [AuditLogService,],
    exports: [AuditLogService,],
})
export class AuditLogModule { }