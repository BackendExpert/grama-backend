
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
    _id: string;
    roleId?: string | Types.ObjectId;
    role?: string;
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

        // Routes without permission metadata are not restricted
        // by this guard.
        if (!requiredPermissions || requiredPermissions.length === 0) {
            return true;
        }

        const request = context.switchToHttp().getRequest<PermissionRequest>();

        const user = request.user;

        if (!user) {
            throw new UnauthorizedException('Authentication required');
        }

        if (!user._id || !Types.ObjectId.isValid(user._id)) {
            throw new UnauthorizedException('Invalid user identity');
        }

        // Load the current user from the database.
        const dbUser = await this.userModel
            .findById(user._id)
            .select('roleId accountStatus')
            .exec();

        if (!dbUser) {
            throw new UnauthorizedException('User not found');
        }

        // Check user account status.
        if (dbUser.accountStatus !== AccountStatus.ACTIVE) {
            throw new ForbiddenException('Your account is not active');
        }

        // Use roleId stored in the database.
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

        // Check role status before any permission bypass.
        if (role.roleStatus !== RoleStatus.ACTIVE) {
            throw new ForbiddenException('Your role is not active');
        }

        // SUPER_ADMIN bypasses all permission and condition checks.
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
        // No conditions means permission is allowed.
        if (!groups || groups.length === 0) {
            return true;
        }

        // Every group must pass.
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
        if (condition.type === PermissionConditionType.TIME) {
            return new Date().toISOString().substring(11, 16);
        }

        if (condition.type === PermissionConditionType.DATE) {
            return new Date().toISOString().substring(0, 10);
        }

        // Only allow explicitly defined context fields.
        const allowedFields = [
            'userId',
            '_id',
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
                return (
                    currentTime >= start &&
                    currentTime <= end
                );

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

        switch (operator) {
            case PermissionConditionOperator.EQUALS:
                return currentDate === expectedValue['value'];

            case PermissionConditionOperator.NOT_EQUALS:
                return currentDate !== expectedValue['value'];

            case PermissionConditionOperator.GREATER_THAN:
                return currentDate > expectedValue['value'];

            case PermissionConditionOperator.GREATER_THAN_OR_EQUAL:
                return currentDate >= expectedValue['value'];

            case PermissionConditionOperator.LESS_THAN:
                return currentDate < expectedValue['value'];

            case PermissionConditionOperator.LESS_THAN_OR_EQUAL:
                return currentDate <= expectedValue['value'];

            case PermissionConditionOperator.BETWEEN:
                return (
                    currentDate >= start &&
                    currentDate <= end
                );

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
                return (
                    Array.isArray(value) &&
                    value.includes(actualValue)
                );

            case PermissionConditionOperator.NOT_IN:
                return (
                    Array.isArray(value) &&
                    !value.includes(actualValue)
                );

            case PermissionConditionOperator.GREATER_THAN:
                return actualValue > value;

            case PermissionConditionOperator.GREATER_THAN_OR_EQUAL:
                return actualValue >= value;

            case PermissionConditionOperator.LESS_THAN:
                return actualValue < value;

            case PermissionConditionOperator.LESS_THAN_OR_EQUAL:
                return actualValue <= value;

            case PermissionConditionOperator.CONTAINS:
                return (
                    Array.isArray(actualValue) &&
                    actualValue.includes(value)
                );

            case PermissionConditionOperator.NOT_CONTAINS:
                return (
                    Array.isArray(actualValue) &&
                    !actualValue.includes(value)
                );

            case PermissionConditionOperator.EXISTS:
                return actualValue !== undefined &&
                    actualValue !== null;

            case PermissionConditionOperator.NOT_EXISTS:
                return actualValue === undefined ||
                    actualValue === null;

            default:
                return false;
        }
    }
}
