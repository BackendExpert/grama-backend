import { Body, Controller, Post, Req } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { RegistationDto } from "./dtos/registation.dto";
import type { Request } from "express";

@Controller('api/v1/auth')
export class AuthController {
    constructor (
        private readonly authService: AuthService
    ) { }

    @Post('/register')
    async Registation (
        @Body() dto: RegistationDto,
        @Req() request: Request,
    ) {
        
    }
}