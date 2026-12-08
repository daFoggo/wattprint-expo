export function initialsOf(name: string | null | undefined, fallback = 'WP'): string {
  const cleaned = name?.trim() ?? '';
  if (!cleaned) return fallback;
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) {
    const first = [...parts[0]][0] ?? '';
    const last = [...parts[parts.length - 1]][0] ?? '';
    return `${first}${last}`.toLocaleUpperCase();
  }
  return [...cleaned].slice(0, 2).join('').toLocaleUpperCase();
}
