import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import {
  createActivitySchema,
  listActivitiesQuerySchema,
} from "@visit-flow/shared";
import { ActivitiesService } from "./activities.service";
import { EntitiesService } from "../entities/entities.service";

describe("Shared Zod validation & Service guards", () => {
  it("menolak from > to serta tanggal kalender tidak valid pada listActivitiesQuerySchema", () => {
    const reversed = listActivitiesQuerySchema.safeParse({
      from: "2026-12-15",
      to: "2026-12-10",
    });
    expect(reversed.success).toBe(false);

    const invalidCalendar = listActivitiesQuerySchema.safeParse({
      from: "2026-02-31",
    });
    expect(invalidCalendar.success).toBe(false);

    const sameDay = listActivitiesQuerySchema.safeParse({
      from: "2026-12-14",
      to: "2026-12-14",
      segment: "",
      status: "",
    });
    expect(sameDay.success).toBe(true);
    if (sameDay.success) {
      expect(sameDay.data.segment).toBeUndefined();
      expect(sameDay.data.from).toBe("2026-12-14");
      expect(sameDay.data.to).toBe("2026-12-14");
    }
  });

  it("menampilkan pesan error Bahasa Indonesia pada createActivitySchema", () => {
    const res = createActivitySchema.safeParse({
      entityId: "",
      segment: "B2G",
      visitDate: "14-12-2026",
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      const messages = res.error.issues.map((i) => i.message);
      expect(messages).toContain("Entitas wajib dipilih");
      expect(messages).toContain("Format tanggal harus YYYY-MM-DD");
    }
  });

  it("menolak create activity dengan 422 jika segmen berbeda dari segmen entitas", async () => {
    const mockDb = {
      select: vi.fn().mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([
              {
                id: "ent-001",
                name: "Melati",
                type: "Instansi",
                segment: "B2G",
                region: "Jakarta Pusat",
              },
            ]),
          }),
        }),
      }),
    };

    const service = new ActivitiesService(mockDb as never);

    await expect(
      service.create(
        { entityId: "ent-001", segment: "B2B", visitDate: "2026-12-14" },
        {
          id: "11111111-1111-4111-8111-111111111111",
          name: "Raka",
          email: "sales1@demo.test",
          role: "SALES",
        },
      ),
    ).rejects.toThrow(UnprocessableEntityException);
  });

  it("menolak duplikat activity (23505) dengan 409 ConflictException", async () => {
    const pgErr = Object.assign(new Error("duplicate"), { code: "23505" });
    const mockDb = {
      select: vi.fn().mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([
              {
                id: "ent-001",
                name: "Melati",
                type: "Instansi",
                segment: "B2G",
                region: "Jakarta Pusat",
              },
            ]),
          }),
        }),
      }),
      insert: vi.fn().mockReturnValue({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockRejectedValue(pgErr),
        }),
      }),
    };

    const service = new ActivitiesService(mockDb as never);

    await expect(
      service.create(
        { entityId: "ent-001", segment: "B2G", visitDate: "2026-12-14" },
        {
          id: "11111111-1111-4111-8111-111111111111",
          name: "Raka",
          email: "sales1@demo.test",
          role: "SALES",
        },
      ),
    ).rejects.toThrow(ConflictException);
  });

  it("mengembalikan 404 saat updateStatus tidak menemukan activity milik SALES", async () => {
    const mockDb = {
      update: vi.fn().mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([]),
          }),
        }),
      }),
    };

    const service = new ActivitiesService(mockDb as never);

    await expect(
      service.updateStatus(
        "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        { status: "VISITED" },
        {
          id: "11111111-1111-4111-8111-111111111111",
          name: "Raka",
          email: "sales1@demo.test",
          role: "SALES",
        },
      ),
    ).rejects.toThrow(NotFoundException);
  });

  it("EntitiesService fallback ke riwayat tanpa duplikat saat master kosong", async () => {
    const mockDb = {
      select: vi.fn().mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockResolvedValue([]),
          }),
        }),
      }),
      selectDistinctOn: vi.fn().mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockResolvedValue([
              {
                id: "act-1",
                name: "Harapan Jaya",
                type: "Instansi",
                segment: "B2G",
                region: "Bogor",
              },
              {
                id: "act-2",
                name: "harapan jaya",
                type: "Instansi",
                segment: "B2G",
                region: "Bogor",
              },
              {
                id: "act-3",
                name: "Harapan Jaya",
                type: "Perusahaan",
                segment: "B2B",
                region: "Bekasi",
              },
            ]),
          }),
        }),
      }),
    };

    const service = new EntitiesService(mockDb as never);
    const result = await service.list({ search: "Harapan" });

    expect(result).toHaveLength(2);
    expect(result.every((item) => item.source === "history")).toBe(true);
    expect(result.map((item) => `${item.name} (${item.type})`)).toEqual([
      "Harapan Jaya (Instansi)",
      "Harapan Jaya (Perusahaan)",
    ]);
  });
});
