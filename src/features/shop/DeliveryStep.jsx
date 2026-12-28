import { Button, Field } from '../../components/ui'
import { rupiah } from '../../lib/format'
import { PICKUP_SHIPPING } from '../../lib/orders'
import { Choices, TextButton } from './CheckoutParts'
import Destination from './Destination'
import LocationPicker from './LocationPicker'

/* How the order reaches the buyer. The address follows the choice, because picking up needs no street. */
export default function DeliveryStep({ shipping, options, onShipping, address, editing, onEdit, field, errors, form, onLocation, onSave }) {
  const pickup = shipping.id === PICKUP_SHIPPING.id
  return (
    <>
      <Choices
        name="kirim"
        legend="Pilih pengiriman"
        value={shipping.id}
        onChange={onShipping}
        options={options.map((s) => ({ id: s.id, title: s.label, note: s.id === PICKUP_SHIPPING.id ? s.eta : `Perkiraan ${s.eta}`, aside: s.fee ? rupiah(s.fee) : 'Gratis' }))}
      />
      <div className="mt-6 flex items-start justify-between gap-4">
        <h3 className="font-semibold text-soft">{pickup ? 'Diambil oleh' : 'Dikirim ke'}</h3>
        {!editing && (
          <TextButton className="-my-2.5" onClick={onEdit}>
            {pickup ? 'Ubah data' : 'Ubah alamat'}
          </TextButton>
        )}
      </div>
      {editing ? (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            onSave()
          }}
          className="mt-3 grid gap-4 sm:grid-cols-2"
        >
          <Field label="Nama penerima" error={errors.name}>{(p) => <input {...p} className="field" autoComplete="name" maxLength={60} {...field('name')} />}</Field>
          <Field label="Nomor telepon" error={errors.phone}>{(p) => <input {...p} type="tel" className="field" autoComplete="tel" {...field('phone')} />}</Field>
          {!pickup && (
            <>
              <LocationPicker lat={form.lat} lng={form.lng} onPick={onLocation} />
              <Field label="Alamat" error={errors.street}>{(p) => <input {...p} className="field" autoComplete="street-address" maxLength={240} {...field('street')} />}</Field>
              <Field label="Kota atau kabupaten" error={errors.city}>{(p) => <input {...p} className="field" autoComplete="address-level2" maxLength={60} {...field('city')} />}</Field>
            </>
          )}
          <Button type="submit" variant="main" className="sm:col-span-2 sm:justify-self-start">
            {pickup ? 'Simpan data' : 'Simpan alamat'}
          </Button>
        </form>
      ) : (
        <div className="mt-1">
          <Destination address={address} pickup={pickup} />
        </div>
      )}
    </>
  )
}
