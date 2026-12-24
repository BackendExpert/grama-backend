
import {
    IsString,
    IsNotEmpty,
    IsEmail,
    IsOptional,
    IsArray,
    IsEnum,
    IsBoolean,
    IsNumber,
    Matches,
    ValidateNested,
    ArrayNotEmpty,
    ArrayUnique,
    ArrayMaxSize,
    IsMongoId,
    Validate,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
    TenantLanguage,
    TenantDateFormat,
    WorkingDay,
} from 'src/comman/schams/tenant.schema';

export class OfficeLocationDto {
    @IsString()
    @IsNotEmpty()
    type!: 'Point';

    @IsArray()
    @ArrayNotEmpty()
    @ArrayMaxSize(2)
    @IsNumber({}, { each: true })
    coordinates!: [number, number];
}

export class WorkingHoursDto {
    @IsString()
    @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    start!: string;

    @IsString()
    @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    end!: string;
}

export class TenantConfigurationDto {
    @IsString()
    @IsNotEmpty()
    timezone!: string;

    @IsEnum(TenantLanguage)
    language!: TenantLanguage;

    @IsEnum(TenantDateFormat)
    dateFormat!: TenantDateFormat;

    @IsArray()
    @ArrayNotEmpty()
    @ArrayUnique()
    @IsEnum(WorkingDay, { each: true })
    workingDays!: WorkingDay[];

    @ValidateNested()
    @Type(() => WorkingHoursDto)
    workingHours!: WorkingHoursDto;

    @IsBoolean()
    appointmentEnabled!: boolean;

    @IsBoolean()
    notificationsEnabled!: boolean;
}

export class CreateTenantDto {
    @IsString()
    @IsNotEmpty()
    tenant_name!: string;

    @IsString()
    @IsNotEmpty()
    tenant_reference!: string;

    @IsMongoId()
    tenent_admin!: string;

    @IsString()
    @IsNotEmpty()
    tenant_desc!: string;

    @IsString()
    @IsNotEmpty()
    gn_division!: string;

    @IsString()
    @IsNotEmpty()
    district!: string;

    @IsString()
    @IsNotEmpty()
    province!: string;

    @IsString()
    @IsNotEmpty()
    office_address!: string;

    @IsString()
    @IsNotEmpty()
    contact_number!: string;

    @IsEmail()
    contact_email!: string;

    @IsOptional()
    @IsArray()
    @ArrayUnique()
    @IsMongoId({ each: true })
    assigned_officers?: string[];

    @ValidateNested()
    @Type(() => OfficeLocationDto)
    office_location!: OfficeLocationDto;

    @ValidateNested()
    @Type(() => TenantConfigurationDto)
    configuration!: TenantConfigurationDto;
}
