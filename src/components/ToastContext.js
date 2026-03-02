import { createContext } from 'react';

/** Shared context — consumed by useToast hook, provided by ToastProvider */
export const ToastContext = createContext(null);
