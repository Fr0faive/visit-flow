import { z } from "zod";

export const SEGMENTS = ["B2G", "B2B"] as const;
export const VISIT_STATUSES = ["NOT_VISITED", "VISITED"] as const;
export const ROLES = ["ADMIN", "SALES"] as const;

export const segmentSchema = z.enum(SEGMENTS, {
  error: "Segmen wajib dipilih (B2G atau B2B)",
});
export const visitStatusSchema = z.enum(VISIT_STATUSES, {
  error: "Status kunjungan tidak valid",
});

export type Segment = z.infer<typeof segmentSchema>;
export type VisitStatus = z.infer<typeof visitStatusSchema>;
export type Role = (typeof ROLES)[number];

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

const isoDate = z
  .string({ error: "Tanggal kunjungan wajib diisi" })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD")
  .refine(isValidIsoDate, "Tanggal kunjungan tidak valid");

const emptyToUndefined = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((val) => (val === "" || val === null ? undefined : val), schema);

export const loginSchema = z.object({
  email: z
    .string({ error: "Email wajib diisi" })
    .trim()
    .min(1, "Email wajib diisi")
    .email("Format email tidak valid"),
  password: z
    .string({ error: "Password wajib diisi" })
    .min(1, "Password wajib diisi"),
});

export const createActivitySchema = z.object({
  entityId: z
    .string({ error: "Entitas wajib dipilih" })
    .trim()
    .min(1, "Entitas wajib dipilih"),
  segment: segmentSchema,
  visitDate: isoDate,
});

export const updateActivitySchema = z.object({
  status: visitStatusSchema,
});

export const listActivitiesQuerySchema = z
  .object({
    segment: emptyToUndefined(segmentSchema.optional()),
    status: emptyToUndefined(visitStatusSchema.optional()),
    from: emptyToUndefined(isoDate.optional()),
    to: emptyToUndefined(isoDate.optional()),
    search: emptyToUndefined(z.string().trim().optional()),
    salesId: emptyToUndefined(
      z.string().uuid("ID sales tidak valid").optional(),
    ),
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to, {
    path: ["to"],
    message: "Tanggal akhir tidak boleh sebelum tanggal mulai",
  });

export const listEntitiesQuerySchema = z.object({
  segment: emptyToUndefined(segmentSchema.optional()),
  search: emptyToUndefined(z.string().trim().optional()),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateActivityInput = z.infer<typeof createActivitySchema>;
export type UpdateActivityInput = z.infer<typeof updateActivitySchema>;
export type ListActivitiesQuery = z.infer<typeof listActivitiesQuerySchema>;
export type ListEntitiesQuery = z.infer<typeof listEntitiesQuerySchema>;

export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface SalesOption {
  id: string;
  name: string;
  email: string;
}

export interface AuthResponse {
  user: UserDto;
}

export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiErrorResponse {
  message: string;
  errors?: ApiFieldError[];
}

export interface ActivityDto {
  id: string;
  entityId: string | null;
  entityName: string;
  entityType: string;
  region: string;
  segment: Segment;
  visitDate: string;
  status: VisitStatus;
  salesId: string;
  salesName: string;
  visitedAt: string | null;
}

export interface ActivitySummary {
  total: number;
  visited: number;
  notVisited: number;
}

export interface ListActivitiesResponse {
  data: ActivityDto[];
  summary: ActivitySummary;
}

export interface EntityOption {
  id: string;
  name: string;
  type: string;
  segment: Segment;
  region: string;
  source: "master" | "history";
}
