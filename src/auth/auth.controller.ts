
import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { RegistationDto } from "./dtos/registation.dto";
import { EmailVerifyDto } from "./dtos/emailverify.dto";
import { LoginDto } from "./dtos/login.dto";
import type { ClientInfo } from "src/comman/interfaces/client-info.interface";
import { Permissions } from "src/comman/decorator/permission.decorator";
import { JwtAuthGuard } from "src/comman/guards/jwt-auth.guard";
import { PermissionGuard } from "src/comman/guards/permission.guard";
import { ClientInfoDecorator } from "src/comman/decorator/client-info.decorator";
import { UpdatePasswordDTO } from "./dtos/update-password.dto";



@Controller('api/v1/auth')
export class AuthController {
    constructor(
        private readonly authService: AuthService
    ) { }

    @Post('/register')
    Registation(
        @Body() dto: RegistationDto,
        @ClientInfoDecorator() client: ClientInfo
    ) {
        return this.authService.Registation(
            dto,
            client.deviceId,
            client.ipAddress,
            client.userAgent
        );
    }

    @Post('/email-verification')
    emailVerification(
        @Body() dto: EmailVerifyDto,
        @ClientInfoDecorator() client: ClientInfo
    ) {
        return this.authService.emailVerification(
            dto,
            client.deviceId,
            client.ipAddress,
            client.userAgent
        );
    }

    @Post('/login')
    Login(
        @Body() dto: LoginDto,
        @ClientInfoDecorator() client: ClientInfo
    ) {
        return this.authService.Login(
            dto,
            client.deviceId,
            client.ipAddress,
            client.userAgent
        );
    }

    @Post('/forget-password')
    async ForgetPassword(
        @Body('email') email: string,
        @ClientInfoDecorator() client: ClientInfo
    ) {
        return this.authService.forgetPassword(
            email,
            client.deviceId,
            client.ipAddress,
            client.userAgent
        )
    }

    @Post('/update-password')
    async UpdatePassword(
        @Body() dto: UpdatePasswordDTO,
        @Query('token') token: string,
        @ClientInfoDecorator() client: ClientInfo
    ) {
        return this.authService.UpdatePassword(
            token,
            dto,
            client.deviceId,
            client.ipAddress,
            client.userAgent
        )
    }

    // Permission Test

    @Get('/auth-test')
    @UseGuards(JwtAuthGuard, PermissionGuard)
    @Permissions('auth.test')
    async AuthTest() {
        return {
            success: true,
            message: "AUTH TEST"
        };
    }
}
