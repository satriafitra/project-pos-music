export const CATEGORIES = [
  { id: 'elektrik', label: 'Gitar elektrik' },
  { id: 'akustik', label: 'Gitar akustik' },
  { id: 'bass', label: 'Bass' },
  { id: 'ampli', label: 'Ampli' },
  { id: 'efek', label: 'Efek' },
  { id: 'aksesori', label: 'Aksesori' },
]
export const categoryLabel = (id) => CATEGORIES.find((c) => c.id === id)?.label ?? 'Jasa servis'
