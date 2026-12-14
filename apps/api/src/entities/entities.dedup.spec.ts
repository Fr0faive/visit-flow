import { describe, expect, it } from "vitest";
import type { EntityOption } from "@visit-flow/shared";
import { buildEntityDedupKey, deduplicateEntities } from "./entities.dedup";

describe("entities.dedup", () => {
  it("menghapus duplikat dengan key lower(trim(name)) + type", () => {
    const input: EntityOption[] = [
      {
        id: "history:1",
        name: "  Melati  ",
        type: "Instansi",
        segment: "B2G",
        region: "Jakarta Pusat",
        source: "history",
      },
      {
        id: "history:2",
        name: "melati",
        type: "instansi",
        segment: "B2G",
        region: "Jakarta Pusat",
        source: "history",
      },
    ];

    const result = deduplicateEntities(input);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("Melati");
  });

  it("mempertahankan entitas bernama sama jika jenis entitas (type) berbeda", () => {
    const input: EntityOption[] = [
      {
        id: "ent-001",
        name: "Melati",
        type: "Instansi",
        segment: "B2G",
        region: "Jakarta Pusat",
        source: "master",
      },
      {
        id: "ent-002",
        name: "Melati",
        type: "Perusahaan",
        segment: "B2B",
        region: "Jakarta Selatan",
        source: "master",
      },
    ];

    const result = deduplicateEntities(input);
    expect(result).toHaveLength(2);
    expect(buildEntityDedupKey("Melati", "Instansi")).not.toBe(
      buildEntityDedupKey("Melati", "Perusahaan"),
    );
  });
});
