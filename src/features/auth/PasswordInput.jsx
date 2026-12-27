import { useState } from 'react'
import { EyeIcon, EyeSlashIcon } from '@phosphor-icons/react'
import { IconButton } from '../../components/ui'

export default function PasswordInput(props) {
  const [shown, setShown] = useState(false)
  return (
    <div className="relative">
      <input {...props} type={shown ? 'text' : 'password'} className="field min-h-12! pr-12!" />
      <IconButton
        className="absolute! right-0.5 top-0.5"
        label={shown ? 'Sembunyikan password' : 'Lihat password'}
        icon={shown ? EyeSlashIcon : EyeIcon}
        onClick={() => setShown(!shown)}
      />
    </div>
  )
}
