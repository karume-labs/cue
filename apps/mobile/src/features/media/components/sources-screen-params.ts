export const parseTargetNumber = (
  value?: string | string[],
): number | undefined => {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw == null || raw.trim() === "") return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
};
