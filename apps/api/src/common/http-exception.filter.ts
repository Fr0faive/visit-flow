import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import type { ApiErrorResponse, ApiFieldError } from "@visit-flow/shared";
import type { HttpResponse } from "./http.types";

const STATUS_CODE_MAP: Record<number, string> = {
  400: "BAD_REQUEST",
  401: "UNAUTHORIZED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CONFLICT",
  422: "UNPROCESSABLE_ENTITY",
  500: "INTERNAL_SERVER_ERROR",
};

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<HttpResponse>();
    const request = ctx.getRequest<{ url?: string }>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const raw = exception.getResponse();

      let message = exception.message;
      let fields: ApiFieldError[] | undefined;

      if (typeof raw === "string") {
        message = raw;
      } else if (typeof raw === "object" && raw !== null) {
        const obj = raw as {
          message?: string | string[];
          errors?: ApiFieldError[];
        };
        if (Array.isArray(obj.message)) {
          message = obj.message[0] ?? "Permintaan tidak valid";
        } else if (typeof obj.message === "string") {
          message = obj.message;
        }
        if (Array.isArray(obj.errors)) {
          fields = obj.errors;
        }
      }

      const payload: ApiErrorResponse = {
        error: {
          code: STATUS_CODE_MAP[status] ?? `HTTP_${status}`,
          statusCode: status,
          ...(fields ? { fields } : {}),
        },
        message,
        meta: {
          timestamp: new Date().toISOString(),
          path: request?.url,
        },
      };

      response.status(status).json(payload);
      return;
    }

    console.error("Unhandled exception:", exception);
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      },
      message: "Terjadi kesalahan pada server",
      meta: {
        timestamp: new Date().toISOString(),
        path: request?.url,
      },
    } satisfies ApiErrorResponse);
  }
}
