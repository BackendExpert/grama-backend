
import {
    CanActivate,
    ExecutionContext,
    ForbiddenException,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Reflector } from '@nestjs/core';

import { Model, Types } from 'mongoose';
import { Request } from 'express';

import {
    Role,
    RoleStatus,
} from '../schams/role.schema';

import {
    Permission,
    PermissionCondition,
    PermissionConditionGroup,
    PermissionConditionLogic,
    PermissionConditionOperator,
    PermissionConditionType,
} from '../schams/permission.schema';

import {
    User,
    AccountStatus,
} from '../schams/user.schema';

import { PERMISSIONS_KEY } from '../decorator/permission.decorator';

interface AuthenticatedUser {
    id: string;
    email: string;
    roleId: string;
    role: string;
    accountStatus: string;
    emailVerified: boolean;
    tenantId?: string;
}

interface PermissionRequest extends Request {
    user?: AuthenticatedUser;
    permissionContext?: Record<string, any>;
}

@Injectable()
export class PermissionGuard implements CanActivate {
    constructor(
        private readonly reflector: Reflector,

        @InjectModel(Role.name)
        private readonly roleModel: Model<Role>,

        @InjectModel(User.name)
        private readonly userModel: Model<User>,

        @InjectModel(Permission.name)
        private readonly permissionModel: Model<Permission>,
    ) { }

    async canActivate(
        context: ExecutionContext,
    ): Promise<boolean> {
        const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
            PERMISSIONS_KEY,
            [
                context.getHandler(),
                context.getClass(),
            ],
        );

        if (!requiredPermissions || requiredPermissions.length === 0) {
            return true;
        }

        const request = context.switchToHttp().getRequest<PermissionRequest>();

        const user = request.user;

        // console.log('Authenticated User:', user);
        // console.log('User ID:', user?.id);
        // console.log('User ID Type:', typeof user?.id);
        // console.log('Is Valid ObjectId:', user?.id ? Types.ObjectId.isValid(user.id) : false);

        if (!user) {
            throw new UnauthorizedException('Authentication required');
        }

        if (!user.id || !Types.ObjectId.isValid(user.id)) {
            throw new UnauthorizedException('Invalid user identity');
        }

        const dbUser = await this.userModel
            .findById(user.id)
            .select('roleId accountStatus')
            .exec();

        if (!dbUser) {
            throw new UnauthorizedException('User not found');
        }

        if (dbUser.accountStatus !== AccountStatus.ACTIVE) {
            throw new ForbiddenException('Your account is not active');
        }

        const roleId = dbUser.roleId;

        if (!roleId || !Types.ObjectId.isValid(roleId.toString())) {
            throw new ForbiddenException('Invalid user role');
        }

        const role = await this.roleModel
            .findById(roleId)
            .populate('permissions')
            .exec();

        if (!role) {
            throw new ForbiddenException('Role not found');
        }

        if (role.roleStatus !== RoleStatus.ACTIVE) {
            throw new ForbiddenException('Your role is not active');
        }

        if (role.role.toUpperCase() === 'SUPER_ADMIN') {
            return true;
        }

        const assignedPermissions = role.permissions as unknown as Permission[];

        const userContext = {
            ...user,
            userId: dbUser._id.toString(),
            tenantId: request.permissionContext?.tenantId || user.tenantId,
            ...(request.permissionContext || {}),
        };

        for (const requiredPermission of requiredPermissions) {
            const permission = assignedPermissions.find(
                (item) => item.permission_source === requiredPermission.toLowerCase(),
            );

            if (!permission) {
                throw new ForbiddenException(`Missing permission: ${requiredPermission}`);
            }

            const isAllowed = this.evaluatePermissionConditions(
                permission.conditions || [],
                userContext,
            );

            if (!isAllowed) {
                throw new ForbiddenException(`Permission conditions not satisfied: ${requiredPermission}`);
            }
        }

        return true;
    }

    private evaluatePermissionConditions(
        groups: PermissionConditionGroup[],
        context: Record<string, any>,
    ): boolean {
        if (!groups || groups.length === 0) {
            return true;
        }

        return groups.every((group) => {
            const results = group.conditions.map(
                (condition) =>
                    this.evaluateCondition(
                        condition,
                        context,
                    ),
            );

            if (group.logic === PermissionConditionLogic.OR) {
                return results.some(Boolean);
            }

            return results.every(Boolean);
        });
    }

    private evaluateCondition(
        condition: PermissionCondition,
        context: Record<string, any>,
    ): boolean {
        const actualValue = this.getConditionValue(
            condition,
            context,
        );

        const expectedValue = condition.value;

        switch (condition.type) {
            case PermissionConditionType.TIME:
                return this.evaluateTimeCondition(
                    condition.operator,
                    actualValue,
                    expectedValue,
                );

            case PermissionConditionType.DATE:
                return this.evaluateDateCondition(
                    condition.operator,
                    actualValue,
                    expectedValue,
                );

            case PermissionConditionType.USER:
            case PermissionConditionType.TENANT:
                return this.evaluateValueCondition(
                    condition.operator,
                    actualValue,
                    expectedValue,
                );

            default:
                return false;
        }
    }

    private getConditionValue(
        condition: PermissionCondition,
        context: Record<string, any>,
    ): any {
        const now = new Date();

        if (condition.type === PermissionConditionType.TIME) {
            return new Intl.DateTimeFormat('en-GB', {
                timeZone: 'Asia/Colombo',
                hour: '2-digit',
                minute: '2-digit',
                hourCycle: 'h23',
            }).format(now);
        }

        if (condition.type === PermissionConditionType.DATE) {
            if (condition.field === 'day_of_week') {
                return new Intl.DateTimeFormat('en-US', {
                    timeZone: 'Asia/Colombo',
                    weekday: 'long',
                }).format(now).toUpperCase();
            }

            return new Intl.DateTimeFormat('en-CA', {
                timeZone: 'Asia/Colombo',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
            }).format(now);
        }

        const allowedFields = [
            'userId',
            '_id',
            'id',
            'username',
            'email',
            'roleId',
            'accountStatus',
            'emailVerified',
            'tenantId',
        ];

        if (!allowedFields.includes(condition.field)) {
            return undefined;
        }

        return context[condition.field];
    }

    private evaluateTimeCondition(
        operator: PermissionConditionOperator,
        actualValue: any,
        expectedValue: Record<string, any>,
    ): boolean {
        const currentTime = String(actualValue);

        const start = expectedValue['start'];
        const end = expectedValue['end'];

        switch (operator) {
            case PermissionConditionOperator.EQUALS:
                return currentTime === expectedValue['value'];

            case PermissionConditionOperator.NOT_EQUALS:
                return currentTime !== expectedValue['value'];

            case PermissionConditionOperator.GREATER_THAN:
                return currentTime > expectedValue['value'];

            case PermissionConditionOperator.GREATER_THAN_OR_EQUAL:
                return currentTime >= expectedValue['value'];

            case PermissionConditionOperator.LESS_THAN:
                return currentTime < expectedValue['value'];

            case PermissionConditionOperator.LESS_THAN_OR_EQUAL:
                return currentTime <= expectedValue['value'];

            case PermissionConditionOperator.BETWEEN:
                return currentTime >= start && currentTime <= end;

            default:
                return false;
        }
    }

    private evaluateDateCondition(
        operator: PermissionConditionOperator,
        actualValue: any,
        expectedValue: Record<string, any>,
    ): boolean {
        const currentDate = String(actualValue);

        const start = expectedValue['start'];
        const end = expectedValue['end'];
        const value = expectedValue['value'];

        switch (operator) {
            case PermissionConditionOperator.EQUALS:
                return currentDate === value;

            case PermissionConditionOperator.NOT_EQUALS:
                return currentDate !== value;

            case PermissionConditionOperator.IN:
                return Array.isArray(value) && value.includes(currentDate);

            case PermissionConditionOperator.NOT_IN:
                return Array.isArray(value) && !value.includes(currentDate);

            case PermissionConditionOperator.GREATER_THAN:
                return currentDate > value;

            case PermissionConditionOperator.GREATER_THAN_OR_EQUAL:
                return currentDate >= value;

            case PermissionConditionOperator.LESS_THAN:
                return currentDate < value;

            case PermissionConditionOperator.LESS_THAN_OR_EQUAL:
                return currentDate <= value;

            case PermissionConditionOperator.BETWEEN:
                return currentDate >= start && currentDate <= end;

            default:
                return false;
        }
    }

    private evaluateValueCondition(
        operator: PermissionConditionOperator,
        actualValue: any,
        expectedValue: Record<string, any>,
    ): boolean {
        const value = expectedValue['value'];

        switch (operator) {
            case PermissionConditionOperator.EQUALS:
                return actualValue === value;

            case PermissionConditionOperator.NOT_EQUALS:
                return actualValue !== value;

            case PermissionConditionOperator.IN:
                return Array.isArray(value) && value.includes(actualValue);

            case PermissionConditionOperator.NOT_IN:
                return Array.isArray(value) && !value.includes(actualValue);

            case PermissionConditionOperator.GREATER_THAN:
                return actualValue > value;

            case PermissionConditionOperator.GREATER_THAN_OR_EQUAL:
                return actualValue >= value;

            case PermissionConditionOperator.LESS_THAN:
                return actualValue < value;

            case PermissionConditionOperator.LESS_THAN_OR_EQUAL:
                return actualValue <= value;

            case PermissionConditionOperator.CONTAINS:
                return Array.isArray(actualValue) && actualValue.includes(value);

            case PermissionConditionOperator.NOT_CONTAINS:
                return Array.isArray(actualValue) && !actualValue.includes(value);

            case PermissionConditionOperator.EXISTS:
                return actualValue !== undefined && actualValue !== null;

            case PermissionConditionOperator.NOT_EXISTS:
                return actualValue === undefined || actualValue === null;

            default:
                return false;
        }
    }
}
