import { BadRequestException, Injectable, PipeTransform } from "@nestjs/common";
import { ZodType } from "zod";
import type { ApiFieldError } from "@visit-flow/shared";

@Injectable()
export class ZodValidationPipe<T = unknown> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (result.success) {
      return result.data;
    }

    const errors: ApiFieldError[] = result.error.issues.map((issue) => ({
      field: issue.path.length > 0 ? issue.path.join(".") : "_root",
      message: issue.message,
    }));

    const firstMessage = errors[0]?.message ?? "Data yang dikirim tidak valid";

    throw new BadRequestException({
      message: firstMessage,
      errors,
    });
  }
}
