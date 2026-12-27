import { useState } from 'react'
import { Button, Dialog } from '../../components/ui'
import CustomerForm from '../customers/CustomerForm'
import { useShop } from '../../store/useShop'

export default function CustomerPicker({ onClose }) {
  const customers = useShop((s) => s.customers)
  const current = useShop((s) => s.cart.customerId)
  const patchCart = useShop((s) => s.patchCart)
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)
  const q = query.trim().toLowerCase()
  const found = customers.filter((c) => !q || c.name.toLowerCase().includes(q) || c.phone.replace(/\D/g, '').includes(q.replace(/\D/g, '') || '-'))

  if (adding) {
    return <CustomerForm initial={{ name: query }} onClose={onClose} onSaved={(id) => patchCart({ customerId: id })} />
  }

  return (
    <Dialog
      title="Pelanggan nota ini"
      width={460}
      onClose={onClose}
      footer={(close) => (
        <div className="flex flex-wrap justify-between gap-2">
          <Button
            disabled={!current}
            onClick={() => {
              patchCart({ customerId: null })
              close()
            }}
          >
            Lepas pelanggan
          </Button>
          <Button variant="main" onClick={() => setAdding(true)}>
            Pelanggan baru
          </Button>
        </div>
      )}
    >
      {(close) => (
        <>
          <label htmlFor="cari-pelanggan" className="mb-1.5 block text-sm font-semibold">
            Cari nama atau nomor telepon
          </label>
          <input id="cari-pelanggan" className="field" autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} />
          {found.length === 0 ? (
            <p className="py-6 text-soft">
              {q ? `Tidak ada pelanggan bernama "${query}". Simpan sebagai pelanggan baru.` : 'Belum ada pelanggan tersimpan.'}
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {found.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    aria-pressed={c.id === current}
                    onClick={() => {
                      patchCart({ customerId: c.id })
                      close()
                    }}
                    className="flex min-h-13 w-full items-center justify-between gap-3 rounded-ctl px-2 text-left hover:bg-sunken aria-pressed:bg-surf aria-pressed:text-[#12201c]"
                  >
                    <span className="min-w-0 truncate font-semibold">{c.name}</span>
                    <span className="slim shrink-0">{c.phone}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Dialog>
  )
}
