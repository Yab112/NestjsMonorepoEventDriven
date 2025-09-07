import {
    IsBoolean,
    IsEmail,
    IsNotEmpty,
    IsOptional,
    IsString,
    MinLength
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class LoginUserInput {
    @ApiProperty({ description: 'The phone number or email of the user', example: 'user@example.com' })
    @IsString()
    @IsNotEmpty()
    email: string;

    @ApiProperty({ description: 'The password of the user', example: 'Password123', minLength: 6 })
    @IsString()
    @MinLength(6)
    password: string;
}


export class RegisterUserInput {
    @ApiPropertyOptional({ description: 'The email address of the user', example: 'user@example.com' })
    @IsOptional()
    @IsEmail()
    email?: string;

    @ApiPropertyOptional({ description: 'The password of the user', example: 'Password123', minLength: 6 })
    @IsOptional()
    @IsString()
    @MinLength(6)
    password?: string;

    @ApiPropertyOptional({ description: 'The full name of the user', example: 'John Doe' })
    @IsOptional()
    @IsString()
    fullName?: string;
}

export class VerifyCodeInput {
    @ApiProperty({ description: 'The email address of the user', example: 'user@example.com' })
    @IsString()
    @IsNotEmpty()
    email: string;

    @ApiProperty({ description: 'The verification code sent to the user', example: '123456' })
    @IsString()
    @IsNotEmpty()
    code: string;
}

export class EmailInput {
    @ApiProperty({ description: 'The email address of the user', example: 'user@example.com' })
    @IsString()
    @IsNotEmpty()
    @IsEmail()
    email: string;
}




export class ResetPasswordInput {
    @ApiProperty({
        description: 'The email address associated with the user account',
        example: 'user@example.com',
    })
    @IsString()
    @IsOptional()
    email: string;



    @ApiProperty({
        description: 'The telegram id  associated with the user account',
        example: '123435546',
    })
    @IsOptional()
    @IsString()
    userId: string;

    @ApiProperty({
        description: 'The reset code sent to the user’s email',
        example: '123456',
    })
    @IsString()
    code: string;

    @ApiProperty({
        description: 'The new password for the user account',
        example: 'newpassword123',
    })
    @MinLength(6)
    @IsString()
    newPassword: string;

    @ApiProperty({
        description: 'Whether to reset all active sessions for the user',
        example: true,
    })
    @IsBoolean()
    resetAllSessions: boolean;
}






export class ChangePasswordInput {
    @ApiProperty({
        description: 'The current password of the user',
        example: 'oldpassword123',
    })
    @IsString()
    oldPassword: string;

    @ApiProperty({
        description: 'The new password for the user',
        example: 'newpassword123',
    })
    @MinLength(6)
    @IsString()
    newPassword: string;
}



export class GoogleByAuthenticationDto {
    @ApiProperty({
        description: 'The email you receive from google',
    })
    @IsString()
    @IsNotEmpty()
    email: string

    @ApiProperty({
        description: 'The token you receive from google',
    })
    @IsString()
    @IsNotEmpty()
    token: string
}



export class TelegramByAuthenticationDto {
    @ApiProperty({
        description: 'user is from telegram ',
    })
    @IsString()
    @IsNotEmpty()
    userId: string

    @ApiProperty({
        description: 'The token you receive from our service',
    })
    @IsString()
    @IsNotEmpty()
    token: string
}




export class TelegramQuery {
    @ApiProperty({
        description: 'The unique identifier for the user from Telegram',
    })
    @IsString()
    @IsNotEmpty()
    id: string;


    @ApiProperty({
        description: 'The first name of the user',
    })
    @IsString()
    @IsNotEmpty()
    first_name: string;



    @ApiProperty({
        description: 'The username of the user (optional)',
        required: false,
    })
    @IsOptional()
    @IsString()
    username?: string;

    @ApiProperty({
        description: 'The URL of the user\'s profile photo (optional)',
        required: false,
    })
    @IsOptional()
    @IsString()
    photo_url?: string;

    @ApiProperty({
        description: 'The Unix timestamp of when the authentication was received',
    })
    @IsString()
    @IsNotEmpty()
    auth_date: string;

    @ApiProperty({
        description: 'The hash used for verifying the authenticity of the data',
    })
    @IsString()
    @IsNotEmpty()
    hash: string;
}
