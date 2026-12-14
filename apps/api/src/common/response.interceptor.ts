import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from "@nestjs/common";
import { map, type Observable } from "rxjs";
import type {
  ActivitySummary,
  ApiMeta,
  ApiSuccessResponse,
  PaginationMeta,
} from "@visit-flow/shared";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

@Injectable()
export class ResponseInterceptor
  implements NestInterceptor<unknown, ApiSuccessResponse>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiSuccessResponse> {
    const http = context.switchToHttp();
    const request = http.getRequest<{ method?: string; url?: string }>();
    const response = http.getResponse<{ statusCode?: number }>();

    return next.handle().pipe(
      map((raw) => {
        const statusCode = response?.statusCode ?? 200;
        const defaultCode = statusCode === 201 ? "CREATED" : "OK";
        const defaultMessage =
          statusCode === 201
            ? "Data berhasil dibuat"
            : "Permintaan berhasil diproses";

        const meta: ApiMeta = {
          timestamp: new Date().toISOString(),
          path: request?.url,
        };

        let payload: unknown = raw;
        let message = defaultMessage;
        let messageCode = defaultCode;

        if (isRecord(raw) && "data" in raw) {
          if ("pagination" in raw && raw.pagination) {
            meta.pagination = raw.pagination as PaginationMeta;
          }
          if ("summary" in raw && raw.summary) {
            meta.summary = raw.summary as ActivitySummary;
          }
          payload = raw.data;
        } else if (isRecord(raw) && typeof raw.message === "string" && Object.keys(raw).length === 1) {
          message = raw.message;
          payload = null;
        }

        return {
          meta,
          data: payload,
          message,
          messageCode,
        };
      }),
    );
  }
}
