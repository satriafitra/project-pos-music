import { useState } from 'react'
import clsx from 'clsx'
import { Button, Dialog, Field } from '../../components/ui'
import { rupiah } from '../../lib/format'
import { voucherCut, voucherProblem } from '../../lib/vouchers'
import { TextButton } from './CheckoutParts'
import VoucherTicket from './VoucherTicket'

function CodeForm({ vouchers, context, onFound }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const submit = (e) => {
    e.preventDefault()
    const text = code.trim().toUpperCase()
    const found = vouchers.find((v) => v.code === text)
    const why = !text ? 'Tulis kode vouchernya.' : found ? voucherProblem(found, context) : `Kode ${text} tidak ditemukan.`
    if (why) return setError(why)
    onFound(found.id)
  }
  return (
    <form onSubmit={submit} noValidate>
      <Field label="Punya kode voucher?" error={error}>
        {(p) => (
          <div className="flex gap-2">
            <input
              {...p}
              className="field min-w-0 flex-1 uppercase"
              autoComplete="off"
              maxLength={20}
              value={code}
              onChange={(e) => {
                setCode(e.target.value)
                setError('')
              }}
            />
            <Button type="submit">Pakai</Button>
          </div>
        )}
      </Field>
    </form>
  )
}

const Saving = ({ children }) => <p className="mt-1 text-sm font-semibold text-alert">{children}</p>

/* The page shows one ticket: the voucher in use, or the one that saves the most. The rest wait in a side sheet. */
export default function VoucherPicker({ vouchers, context, fee, value, onChange }) {
  const [open, setOpen] = useState(false)
  const rows = vouchers
    .filter((v) => v.active)
    .map((v) => {
      const why = voucherProblem(v, context)
      const { cut, shipCut } = voucherCut(v, context.lines, fee)
      return { v, why, save: why ? 0 : cut + shipCut }
    })
    .sort((a, b) => b.save - a.save)
  const used = rows.find((r) => r.v.id === value && !r.why)
  const shown = used ?? (rows[0]?.save > 0 ? rows[0] : null)

  return (
    <>
      {shown ? (
        <div className="slip-shadow max-w-xl">
          <VoucherTicket voucher={shown.v} products={context.products} className="rounded-ctl" note={<Saving>{used ? `Dipakai, hemat ${rupiah(shown.save)}` : `Bisa hemat ${rupiah(shown.save)}`}</Saving>} />
        </div>
      ) : (
        <p className="text-soft">{rows.length ? 'Belum ada voucher yang cocok untuk pesanan ini.' : 'Penjual sedang tidak membagikan voucher.'}</p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
        {shown && !used && (
          <Button variant="main" onClick={() => onChange(shown.v.id)}>
            Pakai {shown.v.code}
          </Button>
        )}
        <TextButton onClick={() => setOpen(true)}>{used ? 'Ganti voucher' : rows.length > 1 ? 'Lihat voucher lain' : 'Masukkan kode'}</TextButton>
        {used && <TextButton onClick={() => onChange(null)}>Lepas</TextButton>}
      </div>

      {open && (
        <Dialog title="Pilih voucher" side width={480} onClose={() => setOpen(false)}>
          {(close) => {
            const pick = (id) => {
              onChange(id)
              close()
            }
            return (
              <>
                <CodeForm vouchers={vouchers} context={context} onFound={pick} />
                <ul className="mt-6 grid gap-3">
                  {rows.map(({ v, why, save }) => {
                    const on = used?.v.id === v.id
                    return (
                      <li key={v.id}>
                        <button
                          type="button"
                          aria-pressed={on}
                          disabled={Boolean(why)}
                          onClick={() => pick(on ? null : v.id)}
                          className={clsx('block w-full rounded-ctl border-2 text-left transition-colors', on ? 'border-pine' : 'border-line enabled:hover:border-edge')}
                        >
                          <VoucherTicket voucher={v} products={context.products} off={Boolean(why)} className="rounded-[12px]" note={why ? <p className="mt-1 text-sm font-semibold">{why}</p> : <Saving>{on ? 'Dipakai, hemat' : 'Hemat'} {rupiah(save)}</Saving>} />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </>
            )
          }}
        </Dialog>
      )}
    </>
  )
}
