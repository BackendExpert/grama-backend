import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { InjectModel } from "@nestjs/mongoose";
import { Model, Types } from "mongoose";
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
import { AssignOfficersDto } from "./dtos/assign-officers.dto";
import { UpdateTenantDto } from "./dtos/update-tenent.dto";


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
        ipAddress: string,
        userAgent: string | null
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
        ipAddress: string,
        userAgent: string | null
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

        const checkadmin_already_assign = await this.tenantModel.findOne({
            "tenent_admin.user": tenent_admin._id
        });

        if (checkadmin_already_assign) {
            throw new ConflictException("The User already Assign as Tenent Admin");
        }

        const create_tenant = await this.tenantModel.create({
            tenant_name: dto.tenant_name,
            tenant_reference: dto.tenant_reference,
            tenent_admin: {
                user: dto.tenent_admin,
                assigned_date: new Date(),
            },
            tenant_desc: dto.tenant_desc,

            district: dto.district,
            gn_division: dto.gn_division,
            province: dto.province,

            office_address: dto.office_address,
            contact_number: dto.contact_number,
            contact_email: dto.contact_email,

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


    async updateTenant(
        user: AuthenticatedUser,
        tenantID: string,
        dto: UpdateTenantDto,
        ipAddress: string,
        userAgent: string | null
    ) {
        const tenant = await this.tenantModel.findById(tenantID);

        if (!tenant) {
            throw new NotFoundException("The Tenant cannot be found");
        }

        const check_tenant = await this.tenantModel.findOne({
            tenant_name: dto.tenant_name,
            _id: { $ne: tenantID }
        });

        if (check_tenant) {
            throw new ConflictException("The Tenant Name Already in System");
        }

        tenant.tenant_name = dto.tenant_name ?? tenant.tenant_name;
        tenant.tenant_reference = dto.tenant_reference ?? tenant.tenant_reference;
        tenant.tenant_desc = dto.tenant_desc ?? tenant.tenant_desc;

        tenant.district = dto.district ?? tenant.district;
        tenant.gn_division = dto.gn_division ?? tenant.gn_division;
        tenant.province = dto.province ?? tenant.province;

        tenant.office_address = dto.office_address ?? tenant.office_address;
        tenant.contact_number = dto.contact_number ?? tenant.contact_number;
        tenant.contact_email = dto.contact_email ?? tenant.contact_email;

        if (dto.office_location) {
            tenant.office_location = {
                type: dto.office_location.type,
                coordinates: dto.office_location.coordinates,
            };
        }

        if (dto.configuration) {
            tenant.configuration = {
                timezone: dto.configuration.timezone ?? tenant.configuration.timezone,
                language: dto.configuration.language ?? tenant.configuration.language,
                dateFormat: dto.configuration.dateFormat ?? tenant.configuration.dateFormat,
                workingDays: dto.configuration.workingDays ?? tenant.configuration.workingDays,

                workingHours: {
                    start: dto.configuration.workingHours?.start ?? tenant.configuration.workingHours.start,
                    end: dto.configuration.workingHours?.end ?? tenant.configuration.workingHours.end,
                },

                appointmentEnabled: dto.configuration.appointmentEnabled ?? tenant.configuration.appointmentEnabled,
                notificationsEnabled: dto.configuration.notificationsEnabled ?? tenant.configuration.notificationsEnabled,
            };
        }

        tenant.updatedBy = new Types.ObjectId(user.id);

        await tenant.save();

        const currentDate = new Date();

        await this.auditlogService.create(
            user.id,
            AuditlogTypes.TENANT,
            SubAuditlogTypes.UPDATE_TENANT,
            {
                ipAddress,
                userAgent: userAgent || undefined,
                description: `Tenant ${tenant.tenant_name} updated at ${currentDate.toLocaleString()}`
            }
        );

        await this.notificationService.CreateNotfication(
            user.id,
            NotificationType.TENANT,
            "Tenant Updated Successfully",
            `Tenant ${tenant.tenant_name} successfully updated at ${currentDate.toLocaleString()}`,
            user.id,
            {
                action: "UPDATE_TENANT"
            }
        );

        await this.emailService.sendNotificationEmail(
            tenant.contact_email,
            tenant.tenant_name,
            `Tenant Updated - ${tenant.tenant_name}`,
            `Tenant ${tenant.tenant_name} information and configuration have been successfully updated.`
        );

        return {
            success: true,
            message: "Tenant Updated Successfully"
        };
    }


    async reAssignTenatAdmin(
        user: AuthenticatedUser,
        tenantID: string,
        email: string,
        ipAddress: string,
        userAgent: string | null
    ) {
        const checkuser = await this.userModel.findOne({ email: email })

        if (!checkuser) {
            throw new NotFoundException("The Given Eamil Cannot be found in the system")
        }

        const check_already_assign = await this.tenantModel.findOne({
            "tenent_admin.user": checkuser._id
        });

        if (check_already_assign) {
            throw new ConflictException("This Admin already Assign for Tenant")
        }

        const tenant = await this.tenantModel.findById(tenantID);

        if (!tenant) {
            throw new NotFoundException("Tenant cannot be found");
        }

        const currentDate = new Date();

        tenant.privos_admins.push({
            user: tenant.tenent_admin.user,
            start_date: tenant.tenent_admin.assigned_date,
            end_date: currentDate
        });

        tenant.tenent_admin = {
            user: checkuser._id,
            assigned_date: currentDate
        };


        tenant.updatedBy = new Types.ObjectId(user.id);

        await tenant.save();

        await this.auditlogService.create(
            user.id,
            AuditlogTypes.TENANT,
            SubAuditlogTypes.REASSIGN_TENANT_ADMIN,
            {
                ipAddress,
                userAgent: userAgent || undefined,
                description: `Tenant Admin ${email} reassigned for tenant ${tenant.tenant_name} at ${currentDate.toLocaleString()}`
            }
        );

        await this.notificationService.CreateNotfication(
            user.id,
            NotificationType.TENANT,
            "Tenant Admin Reassigned",
            `Tenant Admin ${email} successfully assigned to tenant ${tenant.tenant_name}`,
            user.id,
            {
                action: "REASSIGN_TENANT_ADMIN"
            }
        );

        await this.emailService.sendNotificationEmail(
            checkuser.email,
            checkuser.username,
            `Tenant Admin Assigned - ${tenant.tenant_name}`,
            `You have been assigned as the Tenant Admin for ${tenant.tenant_name}.`
        );

        return {
            success: true,
            message: "Tenant Admin Reassigned Successfully"
        };
    }

    async assginOfficers(
        user: AuthenticatedUser,
        tenantID: string,
        dto: AssignOfficersDto,
        ipAddress: string,
        userAgent: string | null
    ) {
        const checkuser = await this.userModel.findOne({ email: dto.email });

        if (!checkuser) {
            throw new NotFoundException("The User cannot be found");
        }

        const role = await this.roleModel.findOne({ role: dto.role });

        if (!role) {
            throw new NotFoundException("The Role cannot be found");
        }

        const tenant = await this.tenantModel.findById(tenantID);

        if (!tenant) {
            throw new NotFoundException("The Tenant cannot be found");
        }

        const checkofficers = await this.tenantModel.findOne({
            assigned_officers: {
                $elemMatch: {
                    user: checkuser._id,
                    end_date: { $exists: false }
                }
            }
        });

        if (checkofficers && checkofficers._id.toString() !== tenantID) {
            throw new ConflictException("This Officer is already assigned to another Tenant");
        }

        const check_same_tenant = await this.tenantModel.findOne({
            _id: tenantID,
            assigned_officers: {
                $elemMatch: {
                    user: checkuser._id,
                    role: { $ne: dto.role },
                    end_date: { $exists: false }
                }
            }
        });

        if (check_same_tenant) {
            throw new ConflictException("This Officer is already assigned with a different role in this Tenant");
        }

        const check_same_role = await this.tenantModel.findOne({
            _id: tenantID,
            assigned_officers: {
                $elemMatch: {
                    user: checkuser._id,
                    role: dto.role,
                    end_date: { $exists: false }
                }
            }
        });

        if (check_same_role) {
            throw new ConflictException("This Officer is already assigned with this role in this Tenant");
        }

        const currentDate = new Date();

        tenant.assigned_officers.push({
            user: checkuser._id,
            role: dto.role,
            start_date: currentDate
        });

        tenant.updatedBy = new Types.ObjectId(user.id);

        await tenant.save();

        await this.auditlogService.create(
            user.id,
            AuditlogTypes.TENANT,
            SubAuditlogTypes.ASSIGN_TENANT_OFFICER,
            {
                ipAddress,
                userAgent: userAgent || undefined,
                description: `Officer ${checkuser.email} assigned as ${dto.role} to tenant ${tenant.tenant_name} at ${currentDate.toLocaleString()}`
            }
        );

        await this.notificationService.CreateNotfication(
            user.id,
            NotificationType.TENANT,
            "Tenant Officer Assigned",
            `Officer ${checkuser.email} successfully assigned as ${dto.role} to tenant ${tenant.tenant_name}`,
            user.id,
            {
                action: "ASSIGN_TENANT_OFFICER"
            }
        );

        await this.notificationService.CreateNotfication(
            checkuser.id,
            NotificationType.TENANT,
            "You Have Been Assigned as a Tenant Officer",
            `You have been assigned as ${dto.role} in tenant ${tenant.tenant_name}`,
            user.id,
            {
                action: "ASSIGN_TENANT_OFFICER"
            }
        );

        await this.emailService.sendNotificationEmail(
            checkuser.email,
            checkuser.username,
            `Tenant Officer Assigned - ${tenant.tenant_name}`,
            `You have been assigned as ${dto.role} in tenant ${tenant.tenant_name}.`
        );

        return {
            success: true,
            message: "Tenant Officer Assigned Successfully"
        };
    }

    async removeOfficers(
        user: AuthenticatedUser,
        tenantID: string,
        dto: AssignOfficersDto,
        ipAddress: string,
        userAgent: string | null
    ) {
        const checkuser = await this.userModel.findOne({ email: dto.email });

        if (!checkuser) {
            throw new NotFoundException("The User cannot be found");
        }

        const role = await this.roleModel.findOne({ role: dto.role });

        if (!role) {
            throw new NotFoundException("The Role cannot be found");
        }

        const tenant = await this.tenantModel.findById(tenantID);

        if (!tenant) {
            throw new NotFoundException("The Tenant cannot be found");
        }

        const checkofficers = tenant.assigned_officers.find(
            (officer) =>
                officer.user.toString() === checkuser._id.toString() &&
                officer.role === dto.role &&
                !officer.end_date
        );

        if (!checkofficers) {
            throw new NotFoundException("This Officer is not currently assigned to this Tenant with the given role");
        }

        const currentDate = new Date();

        tenant.privos_officers.push({
            user: checkofficers.user,
            role: checkofficers.role,
            start_date: checkofficers.start_date,
            end_date: currentDate
        });

        tenant.assigned_officers = tenant.assigned_officers.filter(
            (officer) =>
                !(
                    officer.user.toString() === checkuser._id.toString() &&
                    officer.role === dto.role &&
                    !officer.end_date
                )
        );

        tenant.updatedBy = new Types.ObjectId(user.id);

        await tenant.save();

        await this.auditlogService.create(
            user.id,
            AuditlogTypes.TENANT,
            SubAuditlogTypes.REMOVE_TENANT_OFFICER,
            {
                ipAddress,
                userAgent: userAgent || undefined,
                description: `Officer ${checkuser.email} removed from role ${dto.role} in tenant ${tenant.tenant_name} at ${currentDate.toLocaleString()}`
            }
        );

        await this.notificationService.CreateNotfication(
            user.id,
            NotificationType.TENANT,
            "Tenant Officer Removed",
            `Officer ${checkuser.email} successfully removed from ${dto.role} in tenant ${tenant.tenant_name}`,
            user.id,
            {
                action: "REMOVE_TENANT_OFFICER"
            }
        );

        await this.notificationService.CreateNotfication(
            checkuser.id,
            NotificationType.TENANT,
            "Tenant Officer Assignment Removed",
            `Your ${dto.role} assignment in tenant ${tenant.tenant_name} has been removed.`,
            user.id,
            {
                action: "REMOVE_TENANT_OFFICER"
            }
        );

        await this.emailService.sendNotificationEmail(
            checkuser.email,
            checkuser.username,
            `Tenant Officer Assignment Removed - ${tenant.tenant_name}`,
            `Your assignment as ${dto.role} in tenant ${tenant.tenant_name} has been removed.`
        );

        return {
            success: true,
            message: "Tenant Officer Removed Successfully"
        };
    }
}