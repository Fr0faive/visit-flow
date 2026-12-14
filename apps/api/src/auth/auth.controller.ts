import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
} from "@nestjs/common";
import {
  loginSchema,
  type AuthResponse,
  type LoginInput,
  type UserDto,
} from "@visit-flow/shared";
import type { HttpRequest, HttpResponse } from "../common/http.types";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { AUTH_COOKIE_NAME, REFRESH_COOKIE_NAME } from "./auth.constants";
import { AuthService } from "./auth.service";
import { CurrentUser } from "./current-user.decorator";
import { Public } from "./public.decorator";

const ACCESS_COOKIE_MAX_AGE_MS = 15 * 60 * 1000;
const REFRESH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post("login")
  @HttpCode(HttpStatus.OK)
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: LoginInput,
    @Res({ passthrough: true }) res: HttpResponse,
  ): Promise<AuthResponse> {
    const { user, token, refreshToken } = await this.authService.login(body);
    this.setAuthCookies(res, token, refreshToken);
    return { user };
  }

  @Public()
  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() req: HttpRequest,
    @Res({ passthrough: true }) res: HttpResponse,
  ): Promise<AuthResponse> {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
    try {
      const { user, token, refreshToken } =
        await this.authService.refresh(rawRefreshToken ?? "");
      this.setAuthCookies(res, token, refreshToken);
      return { user };
    } catch (err) {
      this.clearAuthCookies(res);
      throw err;
    }
  }

  @Public()
  @Post("logout")
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() req: HttpRequest,
    @Res({ passthrough: true }) res: HttpResponse,
  ) {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
    await this.authService.revokeRefreshToken(rawRefreshToken);
    this.clearAuthCookies(res);
    return { message: "Berhasil keluar" };
  }

  @Get("me")
  me(@CurrentUser() user: UserDto): AuthResponse {
    return { user };
  }

  private setAuthCookies(
    res: HttpResponse,
    accessToken: string,
    refreshToken: string,
  ) {
    const isProd = process.env.NODE_ENV === "production";
    res.cookie(AUTH_COOKIE_NAME, accessToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      path: "/",
      maxAge: ACCESS_COOKIE_MAX_AGE_MS,
    });
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      path: "/api/auth",
      maxAge: REFRESH_COOKIE_MAX_AGE_MS,
    });
  }

  private clearAuthCookies(res: HttpResponse) {
    const isProd = process.env.NODE_ENV === "production";
    res.clearCookie(AUTH_COOKIE_NAME, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      path: "/",
    });
    res.clearCookie(REFRESH_COOKIE_NAME, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      path: "/api/auth",
    });
  }
}
