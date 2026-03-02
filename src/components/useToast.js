import { useContext } from 'react';
import { ToastContext } from './ToastContext';

/**
 * Hook to fire custom toasts.
 * @returns {{ showToast: (opts: { message: string, type?: 'success'|'warning'|'info', duration?: number }) => void }}
 */
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within <ToastProvider>');
  return ctx;
}
