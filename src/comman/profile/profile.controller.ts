
import {
    Body,
    Controller,
    Get,
    Patch,
    Post,
    Req,
    UploadedFile,
    UseGuards,
    UseInterceptors,
} from "@nestjs/common";

import { ProfileService } from "./profile.service";


import { Permissions } from "../decorator/permission.decorator";

import type { AuthenticatedUser } from "../interfaces/authenticated-user.interface";
import { UpdateProfileDto } from "./dto/update-profile.dto";
import { UpdatePasswordDTO } from "./dto/update-password.dto";

import { getClientIp, getLocationFromIp } from "../utils/location.util";

import type { Request } from "express";

import { FileInterceptor } from "@nestjs/platform-express";
import { profileImageUploadOptions } from "../utils/file-upload.util";
import { JwtAuthGuard } from "../guards/jwt-auth.guard";
import { PermissionGuard } from "../guards/permission.guard";
import { CurrentUser } from "../decorator/current-user.decorator";

@Controller('api/v1/profile')
export class ProfileController {
    constructor(
        private readonly profileService: ProfileService
    ) { }

    @Get('/my-profile')
    @UseGuards(JwtAuthGuard, PermissionGuard)
    @Permissions('profile.read')
    FetchMyProfile(
        @CurrentUser() user: AuthenticatedUser
    ) {
        return this.profileService.FetchMyProfile(user);
    }

    @Patch('/update-my-profile')
    @UseGuards(JwtAuthGuard, PermissionGuard)
    @Permissions('profile.update')
    @UseInterceptors(FileInterceptor('profileImage', profileImageUploadOptions))
    async UpdateProfile(
        @CurrentUser() user: AuthenticatedUser,
        @Body() dto: UpdateProfileDto,
        @UploadedFile() profileImage: any,
        @Req() request: Request,
    ) {
        const ipAddress = getClientIp(request);
        const location = await getLocationFromIp(request);
        const userAgent = request.headers['user-agent'] || null;

        return this.profileService.UpdateProfile(
            user,
            dto,
            profileImage,
            ipAddress,
            location,
            userAgent,
        );
    }

    @Post('/update-password')
    @UseGuards(JwtAuthGuard, PermissionGuard)
    @Permissions('profile.password.update')
    async UpdatePassword(
        @CurrentUser() user: AuthenticatedUser,
        @Body() dto: UpdatePasswordDTO,
        @Req() request: Request,
    ) {
        const ipAddress = getClientIp(request);
        const location = await getLocationFromIp(request);
        const userAgent = request.headers['user-agent'] || null;

        return this.profileService.UpdatePassword(
            user,
            dto,
            ipAddress,
            location,
            userAgent,
        );
    }

    @Get('/my-auditlogs')
    @UseGuards(JwtAuthGuard, PermissionGuard)
    @Permissions('auditlog.read')
    FetchUserAuditlogs(
        @CurrentUser() user: AuthenticatedUser
    ) {
        return this.profileService.FetchMyAuditLogs(user);
    }
}
