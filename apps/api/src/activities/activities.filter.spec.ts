import { describe, expect, it } from "vitest";
import {
  buildActivityWhere,
  resolveActivityFilter,
} from "./activities.filter";

describe("activities.filter", () => {
  const salesA = { id: "11111111-1111-4111-8111-111111111111", role: "SALES" as const };
  const admin = { id: "99999999-9999-4999-8999-999999999999", role: "ADMIN" as const };

  it("memaksa salesId ke user yang login untuk role SALES walau URL dimanipulasi", () => {
    const filter = resolveActivityFilter(
      {
        salesId: "22222222-2222-4222-8222-222222222222",
        segment: "B2G",
        status: "NOT_VISITED",
        from: "2026-12-01",
        to: "2026-12-01",
        search: "  Melati  ",
      },
      salesA,
    );

    expect(filter.salesId).toBe(salesA.id);
    expect(filter.segment).toBe("B2G");
    expect(filter.status).toBe("NOT_VISITED");
    expect(filter.from).toBe("2026-12-01");
    expect(filter.to).toBe("2026-12-01");
    expect(filter.search).toBe("Melati");
  });

  it("mengizinkan ADMIN memfilter salesId spesifik atau melihat semua sales", () => {
    const withSales = resolveActivityFilter(
      { salesId: "22222222-2222-4222-8222-222222222222" },
      admin,
    );
    expect(withSales.salesId).toBe("22222222-2222-4222-8222-222222222222");

    const withoutSales = resolveActivityFilter({}, admin);
    expect(withoutSales.salesId).toBeUndefined();
    expect(buildActivityWhere({}, admin)).toBeUndefined();
  });

  it("menghasilkan SQL where ketika ada filter gabungan termasuk from=to inklusif", () => {
    const where = buildActivityWhere(
      {
        segment: "B2B",
        status: "VISITED",
        from: "2026-12-14",
        to: "2026-12-14",
        search: "Cakrawala",
      },
      admin,
    );

    expect(where).toBeDefined();
  });
});
