function escapeCsv(value: unknown): string {
  if (value === null || value === undefined) return '';
  const text = value instanceof Date ? value.toISOString().slice(0, 10) : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(rows: Array<Record<string, unknown>>, columns?: string[]): string {
  if (!rows.length) return '';
  const keys = columns ?? Object.keys(rows[0]!);
  const header = keys.map(escapeCsv).join(',');
  const body = rows.map((row) => keys.map((key) => escapeCsv(row[key])).join(','));
  return [header, ...body].join('\r\n');
}
