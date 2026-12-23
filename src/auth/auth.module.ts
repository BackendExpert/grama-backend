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

@Module({
    imports: [
        ConfigModule,
        PassportModule,
        // AuditLogModule,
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
            // { name: Profile.name, schema: ProfileSchema },
            { name: Permission.name, schema: PermissionSchema },
            // { name: AuditLog.name, schema: AuditLogSchema },
            { name: Token.name, schema: TokenSchema },
        ])
    ],

    // controllers: [AuthController],
    providers: [AuthService, JwtStrategy],
    exports: [JwtModule, AuthService]
})

export class AuthModule { }