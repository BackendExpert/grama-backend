import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { MongooseModule } from "@nestjs/mongoose";
import { AuthService } from "./auth.service";
import { JwtStrategy } from "./jwt.strategy";
import { PassportModule } from "@nestjs/passport";
import { Token, TokenSchema } from "./schemas/token.schema";
import { User, UserSchema } from "src/comman/schams/user.schema";
import { Role, RoleSchema } from "src/comman/schams/role.schema";
import { Permission, PermissionSchema } from "src/comman/schams/permission.schema";
import { AuthController } from "./auth.controller";
import { Profile, ProfileSchema } from "src/comman/profile/schema/profile.schema";
import { AuditLog, AuditLogSchema } from "src/comman/auditlog/schema/auditlog.schema";
import { AuditLogModule } from "src/comman/auditlog/auditlog.module";
import { EmailService } from "src/comman/email/email.service";
import { NotificationService } from "src/comman/notifications/notification.service";
import { Notification, NotificationSchema } from "src/comman/notifications/schema/notification.schema";

@Module({
    imports: [
        ConfigModule,
        PassportModule,
        AuditLogModule,
        JwtModule.registerAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (config: ConfigService) => ({
                secret: config.getOrThrow<string>('JWT_SECRET'),
                signOptions: { expiresIn: '15m'}
            })
        }),

        MongooseModule.forFeature([
            { name: User.name, schema: UserSchema },
            { name: Role.name, schema: RoleSchema },
            { name: Profile.name, schema: ProfileSchema },
            { name: Permission.name, schema: PermissionSchema },
            { name: AuditLog.name, schema: AuditLogSchema },
            { name: Token.name, schema: TokenSchema },
            { name: Notification.name, schema: NotificationSchema, },
        ])
    ],

    controllers: [AuthController],
    providers: [AuthService, JwtStrategy, EmailService, NotificationService,],
    exports: [JwtModule, AuthService]
})

export class AuthModule { }