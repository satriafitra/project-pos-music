import { can } from '../lib/access'
import { useSession } from './session'
import { useShop } from './useShop'

export function useAccount() {
  const id = useSession((s) => s.accountId)
  return useShop((s) => s.accounts.find((a) => a.id === id && a.active) ?? null)
}
export function useCan(permission) {
  return can(useAccount(), permission)
}
