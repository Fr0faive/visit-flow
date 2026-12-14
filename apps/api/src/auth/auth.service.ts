import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as argon2 from "argon2";
import { eq } from "drizzle-orm";
import type { LoginInput, UserDto } from "@visit-flow/shared";
import { DB, type Database } from "../db/db.module";
import { users } from "../db/schema";

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserDto["role"];
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly jwtService: JwtService,
  ) {}

  async login(input: LoginInput): Promise<{ user: UserDto; token: string }> {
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

    const token = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
    } satisfies JwtPayload);

    return { user, token };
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
}
