export function saveFile(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// A leading apostrophe stops spreadsheets from running user text as a formula.
const cell = (v) => {
  let s = v == null ? '' : String(v)
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[",\n;]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s
}

export function saveCsv(name, header, rows) {
  const body = [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')
  saveFile(name, `\uFEFF${body}`, 'text/csv;charset=utf-8')
}
