import * as crypto from "node:crypto";
import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as argon2 from "argon2";
import { and, eq, gt, isNull } from "drizzle-orm";
import type { LoginInput, UserDto } from "@visit-flow/shared";
import { DB, type Database } from "../db/db.module";
import { refreshTokens, users } from "../db/schema";

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserDto["role"];
}

export interface AuthTokensResult {
  user: UserDto;
  token: string;
  refreshToken: string;
}

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function hashToken(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly jwtService: JwtService,
  ) {}

  async login(input: LoginInput): Promise<AuthTokensResult> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const [found] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (!found) {
      throw new UnauthorizedException("Email atau password salah");
    }

    const valid = await argon2.verify(found.passwordHash, input.password);
    if (!valid) {
      throw new UnauthorizedException("Email atau password salah");
    }

    const user: UserDto = {
      id: found.id,
      name: found.name,
      email: found.email,
      role: found.role,
    };

    return this.issueTokens(user);
  }

  async refresh(rawRefreshToken: string): Promise<AuthTokensResult> {
    if (!rawRefreshToken) {
      throw new UnauthorizedException("Refresh token tidak ditemukan");
    }

    const tokenHash = hashToken(rawRefreshToken);
    const now = new Date();

    const [stored] = await this.db
      .select()
      .from(refreshTokens)
      .where(
        and(
          eq(refreshTokens.tokenHash, tokenHash),
          isNull(refreshTokens.revokedAt),
          gt(refreshTokens.expiresAt, now),
        ),
      )
      .limit(1);

    if (!stored) {
      throw new UnauthorizedException(
        "Refresh token tidak valid atau telah kedaluwarsa",
      );
    }

    const user = await this.findUserById(stored.userId);
    if (!user) {
      throw new UnauthorizedException("Akun tidak ditemukan");
    }

    await this.db
      .update(refreshTokens)
      .set({ revokedAt: now })
      .where(eq(refreshTokens.id, stored.id));

    return this.issueTokens(user);
  }

  async revokeRefreshToken(rawRefreshToken?: string): Promise<void> {
    if (!rawRefreshToken) return;
    const tokenHash = hashToken(rawRefreshToken);
    await this.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(refreshTokens.tokenHash, tokenHash),
          isNull(refreshTokens.revokedAt),
        ),
      );
  }

  async findUserById(userId: string): Promise<UserDto | null> {
    const [found] = await this.db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    return found ?? null;
  }

  private async issueTokens(user: UserDto): Promise<AuthTokensResult> {
    const token = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
    } satisfies JwtPayload);

    const refreshToken = crypto.randomBytes(48).toString("hex");
    await this.db.insert(refreshTokens).values({
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    });

    return { user, token, refreshToken };
  }
}
