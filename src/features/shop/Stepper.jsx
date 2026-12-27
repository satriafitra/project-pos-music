import { MinusIcon, PlusIcon } from '@phosphor-icons/react'
import { IconButton } from '../../components/ui'

export default function Stepper({ name, value, max, min = 1, onChange }) {
  return (
    <div className="inline-flex items-center rounded-full border border-edge bg-panel">
      <IconButton label={`Kurangi ${name}`} icon={MinusIcon} size={16} disabled={value <= min} onClick={() => onChange(value - 1)} />
      <span role="status" className="min-w-8 text-center font-semibold">
        <span className="sr-only">Jumlah </span>
        {value}
      </span>
      <IconButton label={`Tambah ${name}`} icon={PlusIcon} size={16} disabled={value >= max} onClick={() => onChange(value + 1)} />
    </div>
  )
}
