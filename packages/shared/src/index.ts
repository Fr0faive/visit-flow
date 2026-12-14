import { z } from "zod";

export const SEGMENTS = ["B2G", "B2B"] as const;
export const VISIT_STATUSES = ["NOT_VISITED", "VISITED"] as const;
export const ROLES = ["ADMIN", "SALES"] as const;

export const segmentSchema = z.enum(SEGMENTS);
export const visitStatusSchema = z.enum(VISIT_STATUSES);

export type Segment = z.infer<typeof segmentSchema>;
export type VisitStatus = z.infer<typeof visitStatusSchema>;
export type Role = (typeof ROLES)[number];

const isoDate = z
  .string({ error: "Tanggal kunjungan wajib diisi" })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD");

export const loginSchema = z.object({
  email: z.string().min(1, "Email wajib diisi").email("Format email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

export const createActivitySchema = z.object({
  entityId: z.string({ error: "Entitas wajib dipilih" }).min(1, "Entitas wajib dipilih"),
  segment: segmentSchema,
  visitDate: isoDate,
});

export const updateActivitySchema = z.object({ status: visitStatusSchema });

export const listActivitiesQuerySchema = z
  .object({
    segment: segmentSchema.optional(),
    status: visitStatusSchema.optional(),
    from: isoDate.optional(),
    to: isoDate.optional(),
    search: z.string().trim().optional(),
    salesId: z.string().optional(),
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to, {
    path: ["to"],
    message: "Tanggal akhir tidak boleh sebelum tanggal mulai",
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateActivityInput = z.infer<typeof createActivitySchema>;
export type ListActivitiesQuery = z.infer<typeof listActivitiesQuerySchema>;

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
}
export interface ActivitySummary { total: number; visited: number; notVisited: number }
export interface ListActivitiesResponse { data: ActivityDto[]; summary: ActivitySummary }
export interface EntityOption {
  id: string;
  name: string;
  type: string;
  segment: Segment;
  region: string;
  source: "master" | "history";
}
