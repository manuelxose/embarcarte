export interface NavWaypoint {
  name: string;
  lat: number;
  lon: number;
}

export function validWaypoint(value: unknown): value is NavWaypoint {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item['name'] === 'string' &&
    item['name'].trim().length > 0 &&
    item['name'].length <= 60 &&
    typeof item['lat'] === 'number' &&
    Number.isFinite(item['lat']) &&
    Math.abs(item['lat']) <= 90 &&
    typeof item['lon'] === 'number' &&
    Number.isFinite(item['lon']) &&
    Math.abs(item['lon']) <= 180
  );
}

export function readRoute(value: string | null): NavWaypoint[] {
  try {
    const parsed: unknown = value === null ? [] : JSON.parse(value);
    return Array.isArray(parsed) && parsed.length <= 100 && parsed.every(validWaypoint)
      ? parsed.map(({ name, lat, lon }) => ({ name: name.trim(), lat, lon }))
      : [];
  } catch {
    return [];
  }
}
