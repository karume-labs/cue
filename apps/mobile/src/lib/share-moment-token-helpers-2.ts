export const uintIn = (value: unknown, max: number): number | null => {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const rounded = Math.round(value);
  if (rounded < 0) return 0;
  return rounded > max ? max : rounded;
};

export const centiseconds = (value: number): number => {
  if (!Number.isFinite(value)) return 0;
  const cs = Math.round(value * 100);
  if (cs <= 0) return 0;
  return cs > 0xffffffff ? 0xffffffff : cs;
};

export const hashBytes = (hash?: string): number[] | null => {
  if (!hash) return null;
  const clean = hash.trim().toLowerCase();
  if (!/^[0-9a-f]{40}$/.test(clean)) return null;
  const out: number[] = [];
  for (let index = 0; index < 40; index += 2) {
    out.push(Number.parseInt(clean.slice(index, index + 2), 16));
  }
  return out.some((byte) => byte !== 0) ? out : null;
};

export const writeU32 = (
  bytes: number[],
  offset: number,
  value: number,
): void => {
  bytes[offset] = Math.floor(value / 0x1000000) & 0xff;
  bytes[offset + 1] = Math.floor(value / 0x10000) & 0xff;
  bytes[offset + 2] = Math.floor(value / 0x100) & 0xff;
  bytes[offset + 3] = value & 0xff;
};
