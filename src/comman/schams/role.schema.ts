
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type RoleDocument = HydratedDocument<Role>;

export enum RoleStatus {
    ACTIVE = 'ACTIVE',
    LOCKED = 'LOCKED',
    DISABLED = 'DISABLED',
}

@Schema({ timestamps: true, collection: 'role' })
export class Role {
    @Prop({ required: true, unique: true, lowercase: true, trim: true })
    role!: string;

    @Prop({ type: [{ type: Types.ObjectId, ref: 'Permission' }], default: [] })
    permissions!: Types.ObjectId[];

    @Prop({ required: true, enum: RoleStatus, default: RoleStatus.ACTIVE })
    roleStatus!: RoleStatus;
}

export const RoleSchema = SchemaFactory.createForClass(Role);
