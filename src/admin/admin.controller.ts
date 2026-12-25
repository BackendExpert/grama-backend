
import { Body, Controller, ForbiddenException, Post, Req, UseGuards, Param, Patch, Delete } from "@nestjs/common";
import { AdminService } from "./admin.service";
import { JwtAuthGuard } from "src/comman/guards/jwt-auth.guard";
import { PermissionGuard } from "src/comman/guards/permission.guard";
import { Permissions } from "src/comman/decorator/permission.decorator";
import { CurrentUser } from "src/comman/decorator/current-user.decorator";
import type { AuthenticatedUser } from "src/comman/interfaces/authenticated-user.interface";
import type { Request } from "express";
import { CreateTenantAdmin } from "./dtos/create-tenantadmin.dto";
import { CreateTenantDto } from "./dtos/create-tenant.dto";
import { AssignOfficersDto } from "./dtos/assign-officers.dto";
import { UpdateTenantDto } from "./dtos/update-tenent.dto";
import { getClientIp, getLocationFromIp } from "src/comman/utils/location.util";

@Controller('api/v1/admin')
export class AdminController {
    constructor(
        private readonly adminService: AdminService
    ) { }

    private checkSuperAdmin(request: Request) {
        const user = request.user as {
            role?: string;
        };

        if (!user) {
            throw new ForbiddenException('Authentication required');
        }

        if (user.role !== 'SUPER_ADMIN') {
            throw new ForbiddenException('Only SUPER_ADMIN can perform this action');
        }
    }

    @Post('/create-tenant-admin')
    @UseGuards(JwtAuthGuard, PermissionGuard)
    @Permissions('tenant.create-admin')
    async CreateTenantAdmin(
        @CurrentUser() user: AuthenticatedUser,
        @Body() dto: CreateTenantAdmin,
        @Req() request: Request,
    ) {
        this.checkSuperAdmin(request);
        const ipAddress = getClientIp(request);
        const location = await getLocationFromIp(request);
        const userAgent = request.headers['user-agent'] || null;

        return this.adminService.CreateTenantAdmin(
            user,
            dto,
            ipAddress,
            userAgent
        );
    }

    @Post('/create-tenant')
    @UseGuards(JwtAuthGuard, PermissionGuard)
    @Permissions('tenant.create')
    async CreateTenant(
        @CurrentUser() user: AuthenticatedUser,
        @Body() dto: CreateTenantDto,
        @Req() request: Request,
    ) {
        this.checkSuperAdmin(request);
        const ipAddress = getClientIp(request);
        const location = await getLocationFromIp(request);
        const userAgent = request.headers['user-agent'] || null;

        return this.adminService.CreateTenant(user, dto, ipAddress, userAgent);
    }

    @Patch('/update-tenant/:tenantID')
    @UseGuards(JwtAuthGuard, PermissionGuard)
    @Permissions('tenant.update')
    async updateTenant(
        @CurrentUser() user: AuthenticatedUser,
        @Param('tenantID') tenantID: string,
        @Body() dto: UpdateTenantDto,
        @Req() request: Request,
    ) {
        this.checkSuperAdmin(request);
        const ipAddress = getClientIp(request);
        const location = await getLocationFromIp(request);
        const userAgent = request.headers['user-agent'] || null;

        return this.adminService.updateTenant(user, tenantID, dto, ipAddress, userAgent);
    }

    @Patch('/reassign-tenant-admin/:tenantID')
    @UseGuards(JwtAuthGuard, PermissionGuard)
    @Permissions('tenant.reassign-admin')
    async reAssignTenatAdmin(
        @CurrentUser() user: AuthenticatedUser,
        @Param('tenantID') tenantID: string,
        @Body('email') email: string,
        @Req() request: Request,
    ) {
        this.checkSuperAdmin(request);
        const ipAddress = getClientIp(request);
        const location = await getLocationFromIp(request);
        const userAgent = request.headers['user-agent'] || null;

        return this.adminService.reAssignTenatAdmin(user, tenantID, email, ipAddress, userAgent);
    }

    @Post('/assign-officers/:tenantID')
    @UseGuards(JwtAuthGuard, PermissionGuard)
    @Permissions('tenant.assign-officers')
    async assginOfficers(
        @CurrentUser() user: AuthenticatedUser,
        @Param('tenantID') tenantID: string,
        @Body() dto: AssignOfficersDto,
        @Req() request: Request,
    ) {
        this.checkSuperAdmin(request);
        const ipAddress = getClientIp(request);
        const location = await getLocationFromIp(request);
        const userAgent = request.headers['user-agent'] || null;

        return this.adminService.assginOfficers(user, tenantID, dto, ipAddress, userAgent);
    }

    @Post('/remove-officers/:tenantID')
    @UseGuards(JwtAuthGuard, PermissionGuard)
    @Permissions('tenant.remove-officers')
    async removeOfficers(
        @CurrentUser() user: AuthenticatedUser,
        @Param('tenantID') tenantID: string,
        @Body() dto: AssignOfficersDto,
        @Req() request: Request,
    ) {
        this.checkSuperAdmin(request);
        const ipAddress = getClientIp(request);
        const location = await getLocationFromIp(request);
        const userAgent = request.headers['user-agent'] || null;

        return this.adminService.removeOfficers(user, tenantID, dto, ipAddress, userAgent);
    }
}
