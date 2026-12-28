import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeftIcon } from '@phosphor-icons/react'
import { Confirm, Empty } from '../../components/ui'
import CancelDialog from '../../features/orders/CancelDialog'
import OrderStatus from '../../features/orders/OrderStatus'
import OrderSummary from '../../features/orders/OrderSummary'
import PayBox from '../../features/orders/PayBox'
import RateItems from '../../features/orders/RateItems'
import { TextButton } from '../../features/shop/CheckoutParts'
import Destination from '../../features/shop/Destination'
import DraftOrder from '../../features/shop/DraftOrder'
import { Slip } from '../../features/shop/Slip'
import { friendlyDate, rupiah } from '../../lib/format'
import { buyerCanCancel, freeStock, groupUnits, isDeferredPay, isOpenOrder, isPickup, stageLabel } from '../../lib/orders'
import { methodLabel } from '../../lib/pricing'
import { variantOf } from '../../lib/variants'
import { useAccount } from '../../store/useAccount'
import { useShop } from '../../store/useShop'
import { useUi } from '../../store/useUi'

const ACTION = 'min-h-14 shrink-0 rounded-full bg-amber px-7 text-lg font-semibold text-coal transition-[background-color,transform] hover:bg-surf active:scale-[0.98] max-sm:w-full'

export default function MyOrder() {
  const { no } = useParams()
  const { state } = useLocation()
  const navigate = useNavigate()
  const account = useAccount()
  const order = useShop((s) => s.orders.find((o) => o.no === no && o.accountId === account.id))
  const advanceOrder = useShop((s) => s.advanceOrder)
  const setBasket = useShop((s) => s.setBasket)
  const { toast, ringAll } = useUi()
  const [dialog, setDialog] = useState(null)

  useEffect(() => {
    document.title = `${no} | Senar`
  }, [no])

  if (!order)
    return (
      <Empty title="Pesanan tidak ditemukan" body="Nomor ini tidak ada di akun Anda.">
        <Link to="/toko/pesanan" className="inline-flex min-h-11 items-center rounded-full bg-pine px-5 font-semibold text-on-pine">
          Lihat pesanan saya
        </Link>
      </Empty>
    )

  const back = (
    <Link to="/toko/pesanan" className="mb-3 inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4">
      <ArrowLeftIcon weight="bold" size={18} aria-hidden="true" />
      Pesanan saya
    </Link>
  )
  if (order.status === 'draf')
    return (
      <>
        {back}
        <DraftOrder
          key={order.id}
          order={order}
          onPlaced={() => {
            navigate(`/toko/pesanan/${order.no}`, { replace: true, state: { fresh: true } })
            window.scrollTo(0, 0)
          }}
        />
      </>
    )

  const pickup = isPickup(order)
  const waitsForPay = order.status === 'baru' && !isDeferredPay(order.payment)

  const buyAgain = () => {
    const s = useShop.getState()
    const missing = []
    for (const g of groupUnits(order.lines)) {
      const p = s.products.find((x) => x.id === g.productId)
      const variant = variantOf(p, g.variantId)
      const qty = Math.min(g.qty, p?.price ? freeStock(s, p, variant) : 0)
      if (qty) setBasket(g.productId, variant?.id ?? null, qty)
      else missing.push(g.name)
    }
    if (missing.length) toast(`${missing.join(', ')} sedang habis.`)
    navigate('/toko/keranjang')
  }

  return (
    <>
      {back}
      <OrderStatus order={order} fresh={state?.fresh}>
        {order.status === 'dikirim' && (
          <button type="button" className={ACTION} onClick={() => setDialog('receive')}>
            {pickup ? 'Barang sudah diambil' : 'Barang sudah sampai'}
          </button>
        )}
        {!isOpenOrder(order) && (
          <button type="button" className={ACTION} onClick={buyAgain}>
            {order.status === 'dibatalkan' ? 'Masukkan lagi ke keranjang' : 'Beli lagi'}
          </button>
        )}
      </OrderStatus>

      <div className="mt-8 grid items-start gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_410px] lg:grid-rows-[auto_1fr] xl:gap-x-14">
        {waitsForPay && <PayBox order={order} />}
        {order.status === 'diterima' && <RateItems order={order} />}

        <Slip aria-labelledby="nota" className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <h2 id="nota" className="wide text-2xl">
            Rincian pesanan
          </h2>
          <OrderSummary order={order} showSerials />
          <p className="mt-4">
            Cara bayar: <strong>{methodLabel(order.payment)}</strong>
          </p>
        </Slip>

        <div className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
          <section aria-labelledby="alamat" className="border-t border-line pt-5">
            <h2 id="alamat" className="wide mb-2 text-xl">
              {pickup ? 'Ambil di toko' : 'Dikirim ke'}
            </h2>
            <Destination address={order.address} pickup={pickup} />
            {order.note && <p className="mt-2 text-soft">Pesan: {order.note}</p>}
            {order.resi && (
              <p className="mt-2">
                Nomor resi <strong className="[overflow-wrap:anywhere]">{order.resi}</strong>
              </p>
            )}
          </section>
          <section aria-labelledby="riwayat" className="border-t border-line pt-5">
            <h2 id="riwayat" className="wide mb-2 text-xl">
              Riwayat
            </h2>
            <ol className="space-y-1.5">
              {order.history
                .filter((h) => h.status !== 'draf')
                .reverse()
                .map((h) => (
                  <li key={h.status} className="flex flex-wrap justify-between gap-x-4">
                    <span className="font-semibold">{h.status === 'baru' ? 'Pesanan dibuat' : stageLabel(h.status, pickup)}</span>
                    <span className="text-soft">{friendlyDate(h.at)}</span>
                  </li>
                ))}
            </ol>
          </section>
          {buyerCanCancel(order) && (
            <div className="sm:col-span-2">
              <TextButton className="text-alert" onClick={() => setDialog('cancel')}>
                Batalkan pesanan
              </TextButton>
            </div>
          )}
        </div>
      </div>
      {dialog === 'cancel' && <CancelDialog order={order} by="pembeli" onClose={() => setDialog(null)} />}
      {dialog === 'receive' && (
        <Confirm
          title={pickup ? 'Barang sudah diambil di toko?' : 'Paket sudah di tangan Anda?'}
          body={`${order.payment === 'cod' ? `Pastikan ${rupiah(order.total)} sudah dibayar ke kurir. ` : order.payment === 'toko' ? `Pastikan ${rupiah(order.total)} sudah dibayar di kasir. ` : ''}Setelah ini pesanan selesai dan tidak bisa dibatalkan.`}
          action={pickup ? 'Ya, sudah diambil' : 'Ya, sudah sampai'}
          onConfirm={() => {
            if (!advanceOrder(order.id, 'diterima')) return toast('Status pesanan sudah berubah.')
            ringAll()
            toast('Selamat bermain. Pesanan selesai.')
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  )
}
