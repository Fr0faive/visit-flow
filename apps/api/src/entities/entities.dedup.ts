import type { EntityOption } from "@visit-flow/shared";

export function buildEntityDedupKey(name: string, type: string): string {
  return `${name.trim().toLowerCase()}::${type.trim().toLowerCase()}`;
}

export function deduplicateEntities(items: EntityOption[]): EntityOption[] {
  const seen = new Set<string>();
  const result: EntityOption[] = [];

  for (const item of items) {
    const key = buildEntityDedupKey(item.name, item.type);
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push({
      ...item,
      name: item.name.trim(),
      type: item.type.trim(),
    });
  }

  return result;
}
