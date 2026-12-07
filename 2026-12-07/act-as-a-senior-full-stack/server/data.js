export function normalizeRecords(records) {
  const seen = new Set();
  const normalized = [];

  for (const row of records) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const key = JSON.stringify(row);
    if (seen.has(key)) continue;
    seen.add(key);
    normalized.push({ ...row, service: typeof row.service === 'string' ? row.service.trim().toLowerCase() : row.service });
  }
  return normalized;
}

export function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

export function isValidNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

export function calculateMetrics(records) {
  const requests = records.reduce((sum, row) => sum + (isValidNumber(row.requests) ? row.requests : 0), 0);
  const byService = new Map();
  for (const row of records) {
    if (!isValidNumber(row.requests) || !row.service) continue;
    byService.set(row.service, (byService.get(row.service) || 0) + row.requests);
  }
  const leader = [...byService].sort((a, b) => b[1] - a[1])[0];
  return { requests, activeServices: byService.size, leader: leader ? { name: leader[0], requests: leader[1] } : null };
}
