import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { Role, RoleDocument, RoleStatus } from "src/comman/schams/role.schema";
import { User, UserDocument } from "src/comman/schams/user.schema";
import { Token, TokenDocument, TokenTypes } from "./schemas/token.schema";
import { JwtService } from "@nestjs/jwt";
import { Profile, ProfileDocument } from "src/comman/profile/schema/profile.schema";
import { EmailService } from "src/comman/email/email.service";
import { NotificationService } from "src/comman/notifications/notification.service";
import { RegistationDto } from "./dtos/registation.dto";
import { createHash, randomBytes, timingSafeEqual } from "crypto";
import bcrypt from 'bcrypt'
import { AuditLogService } from "src/comman/auditlog/auditlog.service";
import { AuditlogTypes, SubAuditlogTypes } from "src/comman/auditlog/schema/auditlog.schema";
import { EmailVerifyDto } from "./dtos/emailverify.dto";
import { LoginDto } from "./dtos/login.dto";
import { accessSync } from "fs";
import { NotificationType } from "src/comman/notifications/schema/notification.schema";
import { UpdatePasswordDTO } from "./dtos/update-password.dto";

@Injectable()
export class AuthService {
    constructor(
        @InjectModel(User.name)
        private readonly userModel: Model<UserDocument>,

        @InjectModel(Role.name)
        private readonly roleModel: Model<RoleDocument>,

        @InjectModel(Token.name)
        private readonly tokenModel: Model<TokenDocument>,

        @InjectModel(Profile.name)
        private readonly profileModel: Model<ProfileDocument>,

        private readonly emailService: EmailService,
        private readonly notificationService: NotificationService,
        private readonly jwtService: JwtService,
        private readonly auditlogService: AuditLogService,
    ) { }

    private async hashPassword(password: string): Promise<string> {
        return await bcrypt.hash(password, 14);
    }

    private async verifyPassword(
        login_password: string,
        password: string
    ): Promise<boolean> {
        return await bcrypt.compare(login_password, password);
    }

    private async createToken(email: string): Promise<{
        token: string;
        tokenHash: string;
    }> {
        const token = Buffer.from(JSON.stringify({
            email,
            nonce: randomBytes(64).toString("hex"),
            createdAt: Date.now(),
        })).toString("base64url");

        const tokenHash = createHash("sha256")
            .update(token)
            .digest("hex");

        return {
            token,
            tokenHash
        };
    }

    private async createAccessToken(user: UserDocument): Promise<string> {
        const accessToken = await this.jwtService.signAsync({
            sub: user._id.toString(),
            email: user.email,
            username: user.username,
            roleId: user.roleId.toString(),
            tenantID: user.tenantID
        }, {
            expiresIn: '15m',
        });

        return accessToken;
    }

    private async verifyToken(
        token: string,
        storedTokenHash: string
    ): Promise<boolean> {
        if (
            typeof token !== "string" ||
            typeof storedTokenHash !== "string" ||
            !/^[a-f0-9]{64}$/i.test(storedTokenHash)
        ) {
            return false;
        }

        const tokenHash = createHash("sha256")
            .update(token)
            .digest();

        const storedHash = Buffer.from(storedTokenHash, "hex");

        return timingSafeEqual(tokenHash, storedHash);
    }

    private async decodeToken(token: string): Promise<{
        email: string;
        nonce: string;
        createdAt: number;
    } | null> {
        try {
            const decoded = JSON.parse(
                Buffer.from(token, "base64url").toString("utf-8")
            );

            if (
                typeof decoded.email !== "string" ||
                typeof decoded.nonce !== "string" ||
                typeof decoded.createdAt !== "number"
            ) {
                return null;
            }

            return {
                email: decoded.email,
                nonce: decoded.nonce,
                createdAt: decoded.createdAt,
            };
        } catch {
            return null;
        }
    }


    async Registation(
        dto: RegistationDto,
        deviceId: string,
        ipAddress: string,
        userAgent: string,
    ) {
        const user = await this.userModel.findOne({ email: dto.email })

        if (user) {
            throw new ConflictException("The User Already Have account")
        }

        // const role = await this.roleModel.findOne({ role: "VIEWER", roleStatus: RoleStatus.ACTIVE })
        const role = await this.roleModel.findOne({ role: "VIEWER", roleStatus: RoleStatus.ACTIVE }).exec()

        if (!role) {
            throw new NotFoundException("Role Cannot be found or role Not in Active status, Contect Admin")
        }

        const hashPass = await this.hashPassword(dto.password)

        const create_user = await this.userModel.create({
            username: dto.username,
            email: dto.email,
            passwordHash: hashPass,
            roleId: role._id,
        })

        await this.auditlogService.create(
            create_user.id,
            AuditlogTypes.AUTH,
            SubAuditlogTypes.AUTH_REGISTER,
            {
                ipAddress,
                userAgent: userAgent || undefined,
                description: `Registation Success`,
            }
        );

        const email_verify_token = await this.createToken(create_user.email);

        await this.tokenModel.create({
            user: create_user._id,
            type: TokenTypes.EMAIL_VERIFY,
            tokenHash: email_verify_token.tokenHash,
            expiresAt: new Date(Date.now() + 15 * 60 * 1000),
            isUsed: false,
            ipAddress,
            userAgent,
        });

        await this.emailService.sendVerificationEmail(
            create_user.email,
            create_user.username,
            email_verify_token.token
        );

        return {
            success: true,
            message: "Registation Success, Verification Email Send Success",
        };
    }

    async emailVerification(
        dto: EmailVerifyDto,
        deviceId: string,
        ipAddress: string,
        userAgent: string,
    ) {
        const decodedToken = await this.decodeToken(dto.token);

        if (!decodedToken) {
            throw new ConflictException("Invalid Verification Token");
        }

        const { email, nonce, createdAt } = decodedToken;

        if (!email || !nonce || !Number.isFinite(createdAt) || createdAt > Date.now()) {
            throw new ConflictException("Invalid Verification Token");
        }

        const user = await this.userModel.findOne({ email });

        if (!user) {
            throw new NotFoundException("User Not Found");
        }

        if (user.emailVerified) {
            throw new ConflictException("Email Already Verified");
        }

        const tokenHash = createHash("sha256")
            .update(dto.token)
            .digest("hex");

        const storedToken = await this.tokenModel.findOne({
            user: user._id,
            type: TokenTypes.EMAIL_VERIFY,
            tokenHash,
            isUsed: false,
            expiresAt: { $gt: new Date() },
        });

        if (!storedToken) {
            throw new ConflictException("Invalid or Expired Verification Token");
        }


        storedToken.isUsed = true;
        storedToken.usedAt = new Date();

        await storedToken.save();

        user.emailVerified = true;
        await user.save();

        await this.auditlogService.create(
            user.id,
            AuditlogTypes.AUTH,
            SubAuditlogTypes.AUTH_REGISTER,
            {
                ipAddress,
                userAgent: userAgent || undefined,
                description: "Email address verified successfully",
            }
        );

        await this.emailService.sendWelcomeEmail(
            user.email,
            user.username
        );

        return {
            success: true,
            message: "Email Verification Successful",
        };
    }

    async Login(
        dto: LoginDto,
        deviceId: string,
        ipAddress: string,
        userAgent: string,
    ) {
        const user = await this.userModel.findOne({ email: dto.email })

        if (!user) {
            throw new NotFoundException("The User cannot be found")
        }

        if (!user.emailVerified) {
            throw new ConflictException("The Email is Not Verified")
        }

        const isPasswordValid = await this.verifyPassword(
            dto.password,
            user.passwordHash || ""
        );

        if (!isPasswordValid) {
            throw new ConflictException("Invalid Email or Password");
        }

        if (user.accountStatus !== "ACTIVE") {
            throw new ConflictException("The User Account is Not Active");
        }


        const currntUserRole = await this.roleModel.findById(user.roleId)

        if (!currntUserRole) {
            throw new NotFoundException("The Role Cannot be found")
        }

        const userData = {
            username: user.username,
            email: user.email,
            role: user.roleId,
            roleName: currntUserRole.role,
            accountStatus: user.accountStatus,
            tenantID: user.tenantID
        };

        const accessToken = await this.createAccessToken(user);

        const refreshToken = await this.createToken(user.email);

        await this.tokenModel.create({
            user: user._id,
            type: TokenTypes.REFRESH_TOKEN,
            tokenHash: refreshToken.tokenHash,
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            isUsed: false,
            ipAddress,
            userAgent,
        });

        await this.auditlogService.create(
            user.id,
            AuditlogTypes.AUTH,
            SubAuditlogTypes.AUTH_LOGIN,
            {
                ipAddress,
                userAgent: userAgent || undefined,
                description: `User login successful. Device ID: ${deviceId}`,
            }
        );

        return {
            success: true,
            message: "Login Successful",
            user: userData,
            accessToken,
            refreshToken: refreshToken.token,
        };
    }


    async forgetPassword(
        email: string,
        deviceId: string,
        ipAddress: string,
        userAgent: string | null,
    ) {
        const user = await this.userModel.findOne({ email: email });

        if (!user) {
            throw new NotFoundException("The User Cannot be found");
        }

        const check_token = await this.tokenModel.findOne({
            user: user._id,
            type: TokenTypes.PASSWORD_RESET,
            isUsed: false,
            expiresAt: { $gt: new Date() }
        });

        if (check_token) {
            throw new ConflictException("The Reset Token Already send check the email, or try again after sometime");
        }

        const reset_token = await this.createToken(user.email);

        await this.tokenModel.create({
            user: user._id,
            type: TokenTypes.PASSWORD_RESET,
            tokenHash: reset_token.tokenHash,
            expiresAt: new Date(Date.now() + 15 * 60 * 1000),
            isUsed: false,
            ipAddress,
            userAgent: userAgent || undefined,
        });


        await this.emailService.sendPasswordResetEmail(
            user.email,
            user.username,
            reset_token.token
        );

        await this.auditlogService.create(
            user.id,
            AuditlogTypes.AUTH,
            SubAuditlogTypes.AUTH_PASSWORD_RESET,
            {
                ipAddress,
                userAgent: userAgent || undefined,
                description: `Password reset requested successfully. Device ID: ${deviceId}`,
            }
        );

        await this.notificationService.CreateNotfication(
            user.id,
            NotificationType.ACCOUNT,
            "Password Reset Requested",
            `Your password reset request was successfully submitted at ${new Date().toLocaleString()}. Please check your email.`,
            user.id,
            {
                action: "REQUEST_RESET_PASSWORD",
            }
        );

        return {
            success: true,
            message: "Password Reset Email Sent Successfully"
        };
    }

    async UpdatePassword(
        token: string,
        dto: UpdatePasswordDTO,
        deviceId: string,
        ipAddress: string,
        userAgent: string | null,
    ) {
        const decodedToken = await this.decodeToken(token);

        if (!decodedToken) {
            throw new ConflictException("Invalid Password Reset Token");
        }

        const { email, nonce, createdAt } = decodedToken;

        if (!email || !nonce || !Number.isFinite(createdAt) || createdAt > Date.now()) {
            throw new ConflictException("Invalid Password Reset Token");
        }

        const user = await this.userModel.findOne({ email });

        if (!user) {
            throw new NotFoundException("User Not Found");
        }

        const tokenHash = createHash("sha256")
            .update(token)
            .digest("hex");

        const storedToken = await this.tokenModel.findOne({
            user: user._id,
            type: TokenTypes.PASSWORD_RESET,
            tokenHash,
            isUsed: false,
            expiresAt: { $gt: new Date() },
        });

        if (!storedToken) {
            throw new ConflictException("Invalid or Expired Password Reset Token");
        }

        const isValidToken = await this.verifyToken(
            token,
            storedToken.tokenHash
        );

        if (!isValidToken) {
            throw new ConflictException("Invalid Password Reset Token");
        }

        const hashPass = await this.hashPassword(dto.newpassword);

        user.passwordHash = hashPass;
        await user.save();

        storedToken.isUsed = true;
        storedToken.usedAt = new Date();
        await storedToken.save();

        await this.auditlogService.create(
            user.id,
            AuditlogTypes.AUTH,
            SubAuditlogTypes.AUTH_PASSWORD_RESET,
            {
                ipAddress,
                userAgent: userAgent || undefined,
                description: `Password updated successfully. Device ID: ${deviceId}`,
            }
        );

        await this.notificationService.CreateNotfication(
            user.id,
            NotificationType.ACCOUNT,
            "Password Updated Successfully",
            `Your password was successfully updated at ${new Date().toLocaleString()}.`,
            user.id,
            {
                action: "UPDATE_PASSWORD",
            }
        );

        await this.emailService.sendNotificationEmail(
            user.email,
            user.username,
            "Password Updated Successfully",
            `Your account password was successfully updated. If you did not perform this action, please contact the administration team immediately.`
        );

        return {
            success: true,
            message: "Password Updated Successfully",
        };

    }

}