import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Res,
} from "@nestjs/common";
import type { HttpResponse } from "../common/http.types";
import {
  loginSchema,
  type AuthResponse,
  type LoginInput,
  type UserDto,
} from "@visit-flow/shared";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { AUTH_COOKIE_NAME } from "./auth.constants";
import { AuthService } from "./auth.service";
import { CurrentUser } from "./current-user.decorator";
import { Public } from "./public.decorator";

const COOKIE_MAX_AGE_MS = 8 * 60 * 60 * 1000;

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
    const { user, token } = await this.authService.login(body);

    res.cookie(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: COOKIE_MAX_AGE_MS,
    });

    return { user };
  }

  @Public()
  @Post("logout")
  @HttpCode(HttpStatus.OK)
  logout(@Res({ passthrough: true }) res: HttpResponse) {
    res.clearCookie(AUTH_COOKIE_NAME, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });
    return { message: "Berhasil keluar" };
  }

  @Get("me")
  me(@CurrentUser() user: UserDto): AuthResponse {
    return { user };
  }
}
