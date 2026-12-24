import { IsString } from "class-validator";

export class CreateTenantAdmin {
    @IsString()
    email!: string
}