import { Body, ConflictException, Controller, Get, HttpException, Post, Query, Req, Res, UnauthorizedException, UseGuards } from '@nestjs/common'
import { EventService } from '../../../libraries/event'

import { Logger, LoggerService } from '../../../libraries/logger'
import { query, Response } from 'express'
import { CookieService } from '../../../core/cookie'
import { GoogleByAuthenticationDto, TelegramQuery } from './dto/auth.input.dto'
import { Endpoint } from '@/common/constant'
import { AuthService } from './auth.service'
import { UserService } from '../user/user.service'
import { GoogleService } from '@/libraries/google'
import { AuthToken, AuthTokenResponse } from './dto/auth.response.dto'
import { CryptoService } from '@/core/crypto'
import { AUTH_PROVIDER, User } from '@prisma/client'
import { ApiTags } from '@nestjs/swagger'
import { AuthGuard } from '@nestjs/passport'
import { removeKeys } from '@/common/util/object'
import { ConfigurationService } from '@/core/configuration'


@Controller(`${Endpoint.Auth}/telegram`)
@ApiTags("Telegram")
export class TelegramByAuthenticationController {
  private logger: Logger

  constructor(
    private userService: UserService,
    private authService: AuthService,
    private loggerService: LoggerService,
    private configService: ConfigurationService,
    private cookieService: CookieService,
    private cryptoService: CryptoService,
  ) {
    this.logger = this.loggerService.create({
      name: 'TelegramByAuthenticationController',
    })
  }



  @Get('callback')
  async telegramAuthRedirect(@Res() res: Response, @Query() telegramQuery: TelegramQuery) {
    const usr = await this.userService.findOneByTelegramUserId(telegramQuery?.id)
    console.log({ usr })
    if (!usr) await this.register(telegramQuery?.id, telegramQuery?.first_name)
    return res.redirect(`${this.configService.get('SERVER_CLIENT_BASE_URL')}/verify?auth_date=${telegramQuery?.auth_date}&first_name=${telegramQuery?.first_name}&id=${telegramQuery?.id}&username=${telegramQuery?.username}&hash=${telegramQuery?.hash}`);


  }



  @Get('checkToken')
  async checkAndReturnProfile(@Query() query: TelegramQuery,
    @Res({ passthrough: true }) res: Response) {
    this.authService.verifyTelegramAuth(query)
    const user = await this.userService.findOneByTelegramUserId(query?.id)
    if (user?.authProvider != AUTH_PROVIDER.TELEGRAM) {
      throw new HttpException('Please log in with your email and password.', 409);
    }
    const loginAuthToken: AuthToken = await this.authService.generateAuthToken({
      id: user?.id,
      role: user?.role,
    });

    const hashedRefreshToken = await this.cryptoService.createHash(loginAuthToken.refreshToken);
    await this.userService.upsertOne(
      { id: user?.id },
      {
        hashedRefreshToken,
      },
    );
    this.cookieService.setAccessToken(res, loginAuthToken?.refreshToken)
    const pickedUser = removeKeys(user, [
      'password',
      'hashedRefreshToken',
      'verificationCodeHash',
      'verificationCodeExpires',
      "accountStatus"
    ]) as User;
    return { authToken: loginAuthToken, userData: pickedUser }
  }


  private async register(
    userId: string,
    name: string,
  ): Promise<{ user: User }> {
    const createdUser = await this.userService.registerUser({
      telegramUserId: userId,
      fullName: name,
      accountStatus: "EMAIL_VERIFIED",
      authProvider: AUTH_PROVIDER.TELEGRAM
    })
    this.logger.log(`User ${userId} registered with google`)
    return { user: createdUser }
  }


}