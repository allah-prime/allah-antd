/** 导出带 UTF-8 BOM 的 CSV 文件，确保 Excel 打开中文不乱码 */
export function exportRowsToCsv(
  filename: string,
  columns: ReadonlyArray<{ key: string; title: string }>,
  rows: ReadonlyArray<Record<string, unknown>>
): void {
  const escapeCell = (val: unknown): string => {
    const text = val === null || val === undefined ? '' : String(val);
    if (/[",\r\n]/.test(text)) {
      return `"${text.replace(/"/g, '""')}"`;
    }
    return text;
  };
  const header = columns.map((col) => escapeCell(col.title)).join(',');
  const lines = rows.map((row) => columns.map((col) => escapeCell(row[col.key])).join(','));
  const csv = `\uFEFF${[header, ...lines].join('\r\n')}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
