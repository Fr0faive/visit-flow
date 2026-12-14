import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import type { HttpResponse } from "./http.types";
import type { ApiErrorResponse, ApiFieldError } from "@visit-flow/shared";

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<HttpResponse>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const raw = exception.getResponse();

      let message = exception.message;
      let errors: ApiFieldError[] | undefined;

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
          errors = obj.errors;
        }
      }

      const payload: ApiErrorResponse = errors
        ? { message, errors }
        : { message };
      response.status(status).json(payload);
      return;
    }

    console.error("Unhandled exception:", exception);
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Terjadi kesalahan pada server",
    } satisfies ApiErrorResponse);
  }
}
