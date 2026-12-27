/* `paint` is the light ground behind studio photos. `tile` is the strong colour on the category buttons. */
export const CATEGORIES = [
  { id: 'elektrik', label: 'Gitar elektrik', paint: '#fbdca6', tile: 'bg-amber text-coal' },
  { id: 'akustik', label: 'Gitar akustik', paint: '#d3dfc4', tile: 'bg-fern text-white' },
  { id: 'bass', label: 'Bass', paint: '#f5cbb2', tile: 'bg-rust text-white' },
  { id: 'ampli', label: 'Ampli', paint: '#f1ddb4', tile: 'bg-[#f1ddb4] text-coal' },
  { id: 'efek', label: 'Efek', paint: '#eac3b1', tile: 'bg-sienna text-white' },
  { id: 'aksesori', label: 'Aksesori', paint: '#e8dfcc', tile: 'bg-green text-cream' },
]
const find = (id) => CATEGORIES.find((c) => c.id === id)
export const categoryLabel = (id) => find(id)?.label ?? 'Jasa servis'
export const categoryPaint = (id) => find(id)?.paint
