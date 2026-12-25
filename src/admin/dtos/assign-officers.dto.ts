import { IsString } from "class-validator";

export class AssignOfficersDto {
    @IsString()
    email!: string

    @IsString()
    role!: string
}