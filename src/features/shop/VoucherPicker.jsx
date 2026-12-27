import { useState } from 'react'
import clsx from 'clsx'
import { Button, Field } from '../../components/ui'
import { rupiah } from '../../lib/format'
import { voucherCut, voucherProblem } from '../../lib/vouchers'
import VoucherTicket from './VoucherTicket'

/* Lists the running vouchers with what each one saves on this order, or why it cannot be used yet. */
export default function VoucherPicker({ vouchers, context, fee, value, onChange }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const rows = vouchers
    .filter((v) => v.active)
    .map((v) => {
      const why = voucherProblem(v, context)
      const { cut, shipCut } = voucherCut(v, context.lines, fee)
      return { v, why, save: why ? 0 : cut + shipCut }
    })
    .sort((a, b) => b.save - a.save)
  const best = rows[0]?.save

  const submit = (e) => {
    e.preventDefault()
    const text = code.trim().toUpperCase()
    const found = vouchers.find((v) => v.code === text)
    const why = !text ? 'Tulis kode vouchernya.' : found ? voucherProblem(found, context) : `Kode ${text} tidak ditemukan.`
    if (why) return setError(why)
    onChange(found.id)
    setCode('')
  }

  return (
    <>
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
      {rows.length === 0 && <p className="mt-4 text-soft">Penjual sedang tidak membagikan voucher.</p>}
      <ul className="mt-4 grid gap-3 xl:grid-cols-2">
        {rows.map(({ v, why, save }) => {
          const on = value === v.id && !why
          return (
            <li key={v.id}>
              <button
                type="button"
                aria-pressed={on}
                disabled={Boolean(why)}
                onClick={() => onChange(on ? null : v.id)}
                className={clsx('block size-full rounded-ctl border-2 text-left transition-colors', on ? 'border-pine' : 'border-line enabled:hover:border-edge')}
              >
                <VoucherTicket
                  voucher={v}
                  products={context.products}
                  off={Boolean(why)}
                  className="h-full rounded-[12px]"
                  note={
                    why ? (
                      <p className="mt-1 text-sm font-semibold">{why}</p>
                    ) : (
                      <p className="mt-1 text-sm font-semibold text-alert">
                        {on ? 'Dipakai, hemat' : 'Hemat'} {rupiah(save)}
                        {save === best && rows.length > 1 && !on && ', paling besar'}
                      </p>
                    )
                  }
                />
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
