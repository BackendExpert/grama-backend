import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { AuditLogService } from "src/comman/auditlog/auditlog.service";
import { AuditLog, AuditLogDocument, AuditlogTypes, SubAuditlogTypes } from "src/comman/auditlog/schema/auditlog.schema";
import { EmailService } from "src/comman/email/email.service";
import { NotificationService } from "src/comman/notifications/notification.service";
import { Permission, PermissionDocument } from "src/comman/schams/permission.schema";
import { Role, RoleDocument } from "src/comman/schams/role.schema";
import { Tenant, TenantDocument } from "src/comman/schams/tenant.schema";
import { AccountStatus, User, UserDocument } from "src/comman/schams/user.schema";
import { CreateTenantDto } from "./dtos/create-tenant.dto";
import { AuthenticatedUser } from "src/comman/interfaces/authenticated-user.interface";
import { NotificationType } from "src/comman/notifications/schema/notification.schema";
import { CreateTenantAdmin } from "./dtos/create-tenantadmin.dto";
import crypto from 'crypto'
import bcrypt from 'bcrypt'


@Injectable()
export class AdminService {
    constructor(
        @InjectModel(User.name)
        private readonly userModel: Model<UserDocument>,

        @InjectModel(Tenant.name)
        private readonly tenantModel: Model<TenantDocument>,

        @InjectModel(Role.name)
        private readonly roleModel: Model<RoleDocument>,

        @InjectModel(AuditLog.name)
        private readonly auditlogModel: Model<AuditLogDocument>,

        @InjectModel(Permission.name)
        private readonly permissionModel: Model<PermissionDocument>,

        private readonly jwtService: JwtService,
        private readonly notificationService: NotificationService,
        private readonly auditlogService: AuditLogService,
        private readonly emailService: EmailService,
    ) { }

    async CreateTenantAdmin(
        user: AuthenticatedUser,
        dto: CreateTenantAdmin,
        deviceId: string,
        ipAddress: string,
        userAgent: string,
    ) {
        const checkuser = await this.userModel.findOne({ email: dto.email })

        if (checkuser) {
            throw new NotFoundException("The Tenant Admin Already Have an Accout")
        }

        const role = await this.roleModel.findOne({ role: "GRAMA_NILADHARI" })

        if (!role) {
            throw new NotFoundException("The Tenant Admin Role cannot be found")
        }

        const password_admin = crypto.randomBytes(8).toString("hex");
        const hashpass = await bcrypt.hash(password_admin, 12)

        const username = dto.email.split("@")[0];

        const create_admin = await this.userModel.create({
            username: username,
            email: dto.email,
            passwordHash: hashpass,
            roleId: role._id,
            accountStatus: AccountStatus.ACTIVE,
            emailVerified: true
        })

        await this.auditlogService.create(
            user.id,
            AuditlogTypes.TENANT,
            SubAuditlogTypes.CREATE_TENANT_ADMIN,
            {
                ipAddress,
                userAgent: userAgent || undefined,
                description: `Tenent Admin ${dto.email} Created at ${new Date().toLocaleString()} `,
            }
        );


        await this.notificationService.CreateNotfication(
            user.id,
            NotificationType.TENANT,
            "Tenant Admin Created Success",
            `The Tenent ${dto.email} successfully created at ${new Date().toLocaleString()}`,
            user.id,
            {
                action: "CREATE_TENANT",
            }
        );

        await this.notificationService.CreateNotfication(
            create_admin.id,
            NotificationType.TENANT,
            "Now You are a Tenant Admin",
            `The Tenent Admin ${dto.email} and Username ${username} successfully created at ${new Date().toLocaleString()}`,
            user.id,
            {
                action: "CREATE_TENANT_ADMIN",
            }
        );

        await this.emailService.sendNotificationEmail(
            create_admin.email,
            create_admin.username,
            `Tenant Created for ${dto.email}`,
            `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 25px; border: 1px solid #e5e7eb; border-radius: 12px; color: #333;">
                    <h2 style="color: #16a34a;">🎉 Tenant Successfully Created!</h2>

                    <p>Hello <strong>${create_admin.username}</strong>,</p>

                    <div style="background: #f9fafb; padding: 20px; border-radius: 10px; margin: 20px 0;">
                        <h3 style="margin-top: 0;">🔐 Login Credentials</h3>
                        <p>📧 <strong>Email:</strong> ${create_admin.email}</p>
                        <p>👤 <strong>Username:</strong> ${create_admin.username}</p>
                        <p>🔑 <strong>Password:</strong> ${password_admin}</p>
                    </div>

                    <p>🔒 For security reasons, please change your password after your first login.</p>

                    <p>You can now log in and start using your tenant account.</p>

                    <p style="margin-top: 30px;">Best regards,<br><strong>Administration Team</strong></p>

                    <hr style="border: none; border-top: 1px solid #e5e7eb; margin-top: 25px;" />

                    <p style="font-size: 12px; color: #888; text-align: center;">
                        This is an automated notification. Please do not reply to this email.
                    </p>
                </div>
            `
        );


        return {
            success: true,
            message: "Tenent Admin Created Success"
        }
    }

    async CreateTenant(
        user: AuthenticatedUser,
        dto: CreateTenantDto,
        deviceId: string,
        ipAddress: string,
        userAgent: string,
    ) {
        const check_tenent = await this.tenantModel.findOne({ tenant_name: dto.tenant_name })

        if (check_tenent) {
            throw new ConflictException("The Tenant Already in System")
        }

        const role = await this.roleModel.findOne({ role: "GRAMA_NILADHARI" })

        if (!role) {
            throw new NotFoundException("The Role cannot be found")
        }

        const tenent_admin = await this.userModel.findOne({ roleId: role._id })

        if (!tenent_admin) {
            throw new NotFoundException("The Tenant Admin Cannot be found")
        }

        const checkadmin_already_assign = await this.tenantModel.findOne({ tenent_admin: tenent_admin._id })

        if (checkadmin_already_assign) {
            throw new ConflictException("The User already Assign as Tenent Admin")
        }

        const create_tenant = await this.tenantModel.create({
            tenant_name: dto.tenant_name,
            tenant_reference: dto.tenant_reference,
            tenent_admin: dto.tenent_admin,
            tenant_desc: dto.tenant_desc,

            district: dto.district,
            gn_division: dto.gn_division,
            province: dto.province,

            office_address: dto.office_address,
            contact_number: dto.contact_number,
            contact_email: dto.contact_email,

            assigned_officers: dto.assigned_officers ?? [],

            office_location: {
                type: dto.office_location.type,
                coordinates: dto.office_location.coordinates,
            },

            configuration: {
                timezone: dto.configuration.timezone,
                language: dto.configuration.language,
                dateFormat: dto.configuration.dateFormat,
                workingDays: dto.configuration.workingDays,

                workingHours: {
                    start: dto.configuration.workingHours.start,
                    end: dto.configuration.workingHours.end,
                },

                appointmentEnabled: dto.configuration.appointmentEnabled,
                notificationsEnabled: dto.configuration.notificationsEnabled,
            },
        });

        await this.notificationService.CreateNotfication(
            user.id,
            NotificationType.TENANT,
            "Tenant Created Success",
            `The Tenent ${dto.tenant_name} successfully created at ${new Date().toLocaleString()}`,
            user.id,
            {
                action: "CREATE_TENANT",
            }
        );

        await this.auditlogService.create(
            user.id,
            AuditlogTypes.TENANT,
            SubAuditlogTypes.CREATE_TENANT,
            {
                ipAddress,
                userAgent: userAgent || undefined,
                description: `Tenent ${dto.tenant_name} Created at ${new Date().toLocaleString()} `,
            }
        );


        await this.emailService.sendNotificationEmail(
            tenent_admin.email,
            tenent_admin.username,
            `Tenant Created for ${dto.tenant_name}`,
            `Tenant ${dto.tenant_name} created by Admin, Now you can access the Tenent`
        );

        return {
            success: true,
            message: "Tenant Created Success",
        }
    }
}