import { useUserStore } from '@/store/userStore';

export function useRoleAccess() {
  const role = useUserStore((s) => s.user?.role);
  return {
    canViewProParams: role === 'agent' || role === 'admin',
    canToggleProParams: role === 'agent' || role === 'admin',
    canManageCabinets: role === 'admin',
  };
}
