import { IsEmail, IsString, IsStrongPassword } from "class-validator";

export class RegistationDto {
    @IsString()
    username!: string

    @IsEmail()
    email!: string

    @IsStrongPassword()
    password!: string
}