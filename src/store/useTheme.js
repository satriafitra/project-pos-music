import { useEffect } from 'react'
import { useShop } from './useShop'

export function useTheme() {
  const theme = useShop((s) => s.settings.theme)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
}
