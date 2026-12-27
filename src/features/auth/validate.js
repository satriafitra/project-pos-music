/* Each rule returns the message to show, or an empty string. */
export const nameError = (v) => (v.trim().length < 3 ? 'Tulis nama, minimal 3 huruf.' : '')
export const usernameError = (v) => (/^[a-z0-9._]{4,20}$/.test(v.trim().toLowerCase()) ? '' : 'Pakai 4 sampai 20 huruf, angka, titik, atau garis bawah.')
export const passwordError = (v) => (v.replace(/\s/g, '').length < 8 ? 'Password minimal 8 karakter, spasi tidak dihitung.' : /\d/.test(v) ? '' : 'Tambahkan minimal satu angka.')
export const phoneError = (v) => (/^\d{9,14}$/.test(v.replace(/[\s-]/g, '')) ? '' : 'Tulis nomor telepon 9 sampai 14 angka.')

export function check(rules) {
  const errors = Object.fromEntries(Object.entries(rules).filter(([, message]) => message))
  return Object.keys(errors).length ? errors : null
}
/* Moves focus to the first field with a problem, after React has marked it. */
export const focusFirstError = (form) => requestAnimationFrame(() => form.querySelector('[aria-invalid="true"]')?.focus())
