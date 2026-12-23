
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PermissionDocument = HydratedDocument<Permission>;

export enum PermissionConditionType {
    TIME = 'TIME',
    DATE = 'DATE',
    USER = 'USER',
    TENANT = 'TENANT',
}

export enum PermissionConditionOperator {
    EQUALS = 'EQUALS',
    NOT_EQUALS = 'NOT_EQUALS',
    IN = 'IN',
    NOT_IN = 'NOT_IN',
    GREATER_THAN = 'GREATER_THAN',
    GREATER_THAN_OR_EQUAL = 'GREATER_THAN_OR_EQUAL',
    LESS_THAN = 'LESS_THAN',
    LESS_THAN_OR_EQUAL = 'LESS_THAN_OR_EQUAL',
    BETWEEN = 'BETWEEN',
    CONTAINS = 'CONTAINS',
    NOT_CONTAINS = 'NOT_CONTAINS',
    EXISTS = 'EXISTS',
    NOT_EXISTS = 'NOT_EXISTS',
}

export enum PermissionConditionLogic {
    AND = 'AND',
    OR = 'OR',
}

@Schema({ _id: false })
export class PermissionCondition {
    @Prop({ required: true, enum: PermissionConditionType })
    type!: PermissionConditionType;

    @Prop({ required: true, trim: true })
    field!: string;

    @Prop({ required: true, enum: PermissionConditionOperator })
    operator!: PermissionConditionOperator;

    @Prop({ type: Object, required: true })
    value!: Record<string, any>;
}

export const PermissionConditionSchema = SchemaFactory.createForClass(PermissionCondition);

@Schema({ _id: false })
export class PermissionConditionGroup {
    @Prop({ required: true, enum: PermissionConditionLogic, default: PermissionConditionLogic.AND })
    logic!: PermissionConditionLogic;

    @Prop({ type: [PermissionConditionSchema], default: [] })
    conditions!: PermissionCondition[];
}

export const PermissionConditionGroupSchema = SchemaFactory.createForClass(PermissionConditionGroup);

@Schema({ timestamps: true, collection: 'permission' })
export class Permission {
    @Prop({ required: true, unique: true, trim: true, lowercase: true })
    permission_source!: string;

    @Prop({ type: [PermissionConditionGroupSchema], default: [] })
    conditions!: PermissionConditionGroup[];
}

export const PermissionSchema = SchemaFactory.createForClass(Permission);
