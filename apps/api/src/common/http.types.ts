export interface CookieOptions {
  httpOnly?: boolean;
  sameSite?: "lax" | "strict" | "none" | boolean;
  secure?: boolean;
  path?: string;
  maxAge?: number;
}

export interface HttpRequest {
  cookies?: Record<string, string | undefined>;
}

export interface HttpResponse {
  cookie(name: string, value: string, options?: CookieOptions): unknown;
  clearCookie(name: string, options?: CookieOptions): unknown;
  status(code: number): { json(body: unknown): unknown };
}
