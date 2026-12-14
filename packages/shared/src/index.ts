import { z } from "zod";

export const SEGMENTS = ["B2G", "B2B"] as const;
export const VISIT_STATUSES = ["NOT_VISITED", "VISITED"] as const;
export const ROLES = ["ADMIN", "SALES"] as const;
export const ACTIVITY_SORT_FIELDS = [
  "visitDate",
  "entityName",
  "segment",
  "region",
  "status",
  "salesName",
] as const;
export const SORT_ORDERS = ["asc", "desc"] as const;

export const segmentSchema = z.enum(SEGMENTS, {
  error: "Segmen wajib dipilih (B2G atau B2B)",
});
export const visitStatusSchema = z.enum(VISIT_STATUSES, {
  error: "Status kunjungan tidak valid",
});
export const roleSchema = z.enum(ROLES, {
  error: "Role wajib dipilih (ADMIN atau SALES)",
});
export const activitySortBySchema = z.enum(ACTIVITY_SORT_FIELDS);
export const sortOrderSchema = z.enum(SORT_ORDERS);

export type Segment = z.infer<typeof segmentSchema>;
export type VisitStatus = z.infer<typeof visitStatusSchema>;
export type Role = (typeof ROLES)[number];
export type ActivitySortBy = z.infer<typeof activitySortBySchema>;
export type SortOrder = z.infer<typeof sortOrderSchema>;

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
  segment: segmentSchema.optional(),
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
    page: emptyToUndefined(z.coerce.number().int().min(1).optional()),
    limit: emptyToUndefined(z.coerce.number().int().min(1).max(50).optional()),
    sortBy: emptyToUndefined(activitySortBySchema.optional()),
    sortOrder: emptyToUndefined(sortOrderSchema.optional()),
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to, {
    path: ["to"],
    message: "Tanggal akhir tidak boleh sebelum tanggal mulai",
  });

export const listEntitiesQuerySchema = z.object({
  segment: emptyToUndefined(segmentSchema.optional()),
  search: emptyToUndefined(z.string().trim().optional()),
  page: emptyToUndefined(z.coerce.number().int().min(1).optional()),
  limit: emptyToUndefined(z.coerce.number().int().min(1).max(50).optional()),
});

export const createEntitySchema = z.object({
  name: z
    .string({ error: "Nama entitas wajib diisi" })
    .trim()
    .min(2, "Nama entitas minimal 2 karakter")
    .max(120, "Nama entitas maksimal 120 karakter"),
  type: z
    .string({ error: "Jenis entitas wajib diisi" })
    .trim()
    .min(2, "Jenis entitas minimal 2 karakter")
    .max(60, "Jenis entitas maksimal 60 karakter"),
  segment: segmentSchema,
  region: z
    .string({ error: "Wilayah wajib diisi" })
    .trim()
    .min(2, "Wilayah minimal 2 karakter")
    .max(100, "Wilayah maksimal 100 karakter"),
});

export const updateEntitySchema = createEntitySchema.partial();

export const createUserSchema = z.object({
  name: z
    .string({ error: "Nama wajib diisi" })
    .trim()
    .min(2, "Nama minimal 2 karakter")
    .max(100, "Nama maksimal 100 karakter"),
  email: z
    .string({ error: "Email wajib diisi" })
    .trim()
    .email("Format email tidak valid"),
  password: z
    .string({ error: "Password wajib diisi" })
    .min(6, "Password minimal 6 karakter"),
  role: roleSchema,
});

export const updateUserSchema = z.object({
  name: z
    .string({ error: "Nama wajib diisi" })
    .trim()
    .min(2, "Nama minimal 2 karakter")
    .max(100, "Nama maksimal 100 karakter"),
  email: z
    .string({ error: "Email wajib diisi" })
    .trim()
    .email("Format email tidak valid"),
  password: z
    .string()
    .optional()
    .refine(
      (val) => !val || val.length >= 6,
      "Password minimal 6 karakter",
    ),
  role: roleSchema,
});

export const listUsersQuerySchema = z.object({
  search: emptyToUndefined(z.string().trim().optional()),
  role: emptyToUndefined(roleSchema.optional()),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateActivityInput = z.infer<typeof createActivitySchema>;
export type UpdateActivityInput = z.infer<typeof updateActivitySchema>;
export type ListActivitiesQuery = z.infer<typeof listActivitiesQuerySchema>;
export type ListEntitiesQuery = z.infer<typeof listEntitiesQuerySchema>;
export type CreateEntityInput = z.infer<typeof createEntitySchema>;
export type UpdateEntityInput = z.infer<typeof updateEntitySchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;

export interface UserListItem extends UserDto {
  createdAt: string;
}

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

export interface ApiMeta {
  timestamp: string;
  path?: string;
  pagination?: PaginationMeta;
  summary?: ActivitySummary;
}

export interface ApiSuccessResponse<T = unknown> {
  meta: ApiMeta;
  data: T;
  message: string;
  messageCode: string;
}

export interface ApiErrorDetail {
  code: string;
  statusCode: number;
  fields?: ApiFieldError[];
}

export interface ApiErrorResponse {
  error: ApiErrorDetail;
  message: string;
  meta: ApiMeta;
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

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ListActivitiesResponse {
  data: ActivityDto[];
  summary: ActivitySummary;
  pagination: PaginationMeta;
}

export interface MonthlyVisitStat {
  month: string; // YYYY-MM
  visited: number;
  notVisited: number;
  total: number;
}

export interface SegmentVisitStat {
  segment: Segment;
  visited: number;
  notVisited: number;
  total: number;
}

export interface TopEntityVisitStat {
  entityName: string;
  entityType: string;
  visited: number;
  notVisited: number;
  total: number;
}

export interface ActivityStatsResponse {
  byMonth: MonthlyVisitStat[];
  bySegment: SegmentVisitStat[];
  topEntities: TopEntityVisitStat[];
}

export interface EntityOption {
  id: string;
  name: string;
  type: string;
  segment: Segment;
  region: string;
  source: "master" | "history";
  archivedAt?: string | null;
}

export interface ListEntitiesResponse {
  data: EntityOption[];
  pagination: PaginationMeta;
}
