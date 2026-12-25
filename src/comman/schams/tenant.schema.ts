import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type TenantDocument = HydratedDocument<Tenant>;

export enum TenantStatus {
    PENDING = 'PENDING',
    ACTIVE = 'ACTIVE',
    SUSPENDED = 'SUSPENDED',
    LOCKED = 'LOCKED',
    DISABLED = 'DISABLED',
}

export enum TenantLanguage {
    ENGLISH = 'en',
    SINHALA = 'si',
    TAMIL = 'ta',
}

export enum TenantDateFormat {
    ISO = 'YYYY-MM-DD',
    UK = 'DD/MM/YYYY',
    US = 'MM/DD/YYYY',
}

export enum WorkingDay {
    MONDAY = 'MONDAY',
    TUESDAY = 'TUESDAY',
    WEDNESDAY = 'WEDNESDAY',
    THURSDAY = 'THURSDAY',
    FRIDAY = 'FRIDAY',
    SATURDAY = 'SATURDAY',
    SUNDAY = 'SUNDAY',
}

@Schema({ _id: false })
export class OfficeLocation {
    @Prop({ type: String, enum: ['Point'], default: 'Point', required: true })
    type!: 'Point';

    @Prop({ type: [Number], required: true })
    coordinates!: [number, number];
}

export const OfficeLocationSchema = SchemaFactory.createForClass(OfficeLocation);

@Schema({ _id: false })
export class WorkingHours {
    @Prop({ required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ })
    start!: string;

    @Prop({ required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ })
    end!: string;
}

export const WorkingHoursSchema = SchemaFactory.createForClass(WorkingHours);

@Schema({ _id: false })
export class TenantConfiguration {
    @Prop({ required: true, default: 'Asia/Colombo' })
    timezone!: string;

    @Prop({ type: String, enum: TenantLanguage, default: TenantLanguage.ENGLISH })
    language!: TenantLanguage;

    @Prop({ type: String, enum: TenantDateFormat, default: TenantDateFormat.ISO })
    dateFormat!: TenantDateFormat;

    @Prop({
        type: [String],
        enum: WorkingDay,
        default: [
            WorkingDay.MONDAY,
            WorkingDay.TUESDAY,
            WorkingDay.WEDNESDAY,
            WorkingDay.THURSDAY,
            WorkingDay.FRIDAY,
        ],
    })
    workingDays!: WorkingDay[];

    @Prop({ type: WorkingHoursSchema, required: true })
    workingHours!: WorkingHours;

    @Prop({ type: Boolean, default: true })
    appointmentEnabled!: boolean;

    @Prop({ type: Boolean, default: true })
    notificationsEnabled!: boolean;
}

export const TenantConfigurationSchema = SchemaFactory.createForClass(TenantConfiguration);

@Schema({ _id: false })
export class TenantAdminAssignment {
    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    user!: Types.ObjectId;

    @Prop({ type: Date, required: true })
    assigned_date!: Date;

    @Prop({ type: Date })
    removed_date?: Date;
}

export const TenantAdminAssignmentSchema = SchemaFactory.createForClass(TenantAdminAssignment);

@Schema({ _id: false })
export class AdminAssignment {
    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    user!: Types.ObjectId;

    @Prop({ type: Date, required: true })
    start_date!: Date;

    @Prop({ type: Date })
    end_date?: Date;
}

export const AdminAssignmentSchema = SchemaFactory.createForClass(AdminAssignment);

@Schema({ _id: false })
export class OfficerAssignment {
    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    user!: Types.ObjectId;

    @Prop({ type: String, required: true, trim: true })
    role!: string;

    @Prop({ type: Date, required: true })
    start_date!: Date;

    @Prop({ type: Date })
    end_date?: Date;
}

export const OfficerAssignmentSchema = SchemaFactory.createForClass(OfficerAssignment);

@Schema({ timestamps: true, collection: 'tenant' })
export class Tenant {
    @Prop({ required: true, unique: true, trim: true })
    tenant_name!: string;

    @Prop({ required: true, unique: true, trim: true })
    tenant_reference!: string;

    @Prop({ type: TenantAdminAssignmentSchema, required: true })
    tenent_admin!: TenantAdminAssignment;

    @Prop({ required: true, trim: true })
    tenant_desc!: string;

    @Prop({ required: true, trim: true })
    gn_division!: string;

    @Prop({ required: true, trim: true })
    district!: string;

    @Prop({ required: true, trim: true })
    province!: string;

    @Prop({ required: true, trim: true })
    office_address!: string;

    @Prop({ required: true, trim: true })
    contact_number!: string;

    @Prop({ required: true, trim: true, lowercase: true })
    contact_email!: string;

    @Prop({ type: [OfficerAssignmentSchema], default: [] })
    assigned_officers!: OfficerAssignment[];

    @Prop({ type: OfficeLocationSchema, required: true })
    office_location!: OfficeLocation;

    @Prop({ type: TenantConfigurationSchema, required: true })
    configuration!: TenantConfiguration;

    @Prop({ required: true, enum: TenantStatus, default: TenantStatus.PENDING })
    tenentStatus!: TenantStatus;

    @Prop({ type: Date })
    activatedAt?: Date;

    @Prop({ type: Date })
    deactivatedAt?: Date;

    @Prop({ type: [AdminAssignmentSchema], default: [] })
    privos_admins!: AdminAssignment[];

    @Prop({ type: [OfficerAssignmentSchema], default: [] })
    privos_officers!: OfficerAssignment[];

    @Prop({ type: Types.ObjectId, ref: 'User' })
    createdBy?: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'User' })
    updatedBy?: Types.ObjectId;
}

export const TenantSchema = SchemaFactory.createForClass(Tenant);

TenantSchema.index({ office_location: '2dsphere' });
