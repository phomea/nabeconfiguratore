const SHELF_MODEL_FAMILY = [
  "mensola60",
  "mensola80",
  "mensola-mini",
  "mensola-appendi-abiti",
] as const;

const SHELF_MODEL_FAMILY_SET = new Set<string>(SHELF_MODEL_FAMILY);

export const expandShelfModelTargets = (targets?: string[] | null): string[] => {
  const expanded = new Set(targets ?? []);

  if ((targets ?? []).some((target) => SHELF_MODEL_FAMILY_SET.has(target))) {
    SHELF_MODEL_FAMILY.forEach((target) => expanded.add(target));
  }

  return [...expanded];
};

export const isShelfModel = (model?: string | null): boolean =>
  typeof model === "string" && SHELF_MODEL_FAMILY_SET.has(model);

export { SHELF_MODEL_FAMILY };
