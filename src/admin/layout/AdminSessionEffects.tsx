import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/auth';

export function AdminSessionEffects() {
  const queryClient = useQueryClient();
  const status = useAuthStore((state) => state.status);

  useEffect(() => {
    void useAuthStore.getState().initialize();
    const onUnauthorized = () => {
      useAuthStore.getState().forceLogout();
      queryClient.clear();
    };
    window.addEventListener('majlis:unauthorized', onUnauthorized);
    return () => window.removeEventListener('majlis:unauthorized', onUnauthorized);
  }, [queryClient]);

  useEffect(() => {
    if (status === 'unauthenticated') queryClient.clear();
  }, [queryClient, status]);

  return null;
}
