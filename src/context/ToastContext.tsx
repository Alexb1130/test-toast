import {
  createContext,
  useContext,
  useCallback,
  useState,
  type ReactNode,
} from 'react';
import type { Toast, ToastType } from '../types/types';
import { ToastItem } from '../components/ToastItem';

interface AddToastPayload {
  message: string;
  type: ToastType;
  duration?: number;
}

interface ToastContextValue {
  addToast: (toast: AddToastPayload) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

let nextId = 0;

export const ToastProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((payload: AddToastPayload) => {
    setToasts((prev) => {
      // Дедупликация: ищем тост с таким же message + type
      const existing = prev.find(
        (t) => t.message === payload.message && t.type === payload.type,
      );

      if (existing) {
        // Сбрасываем таймер через инкремент timerResetKey
        return prev.map((t) =>
          t.id === existing.id
            ? { ...t, timerResetKey: t.timerResetKey + 1 }
            : t,
        );
      }

      return [
        ...prev,
        {
          ...payload,
          id: String(++nextId),
          timerResetKey: 0,
        },
      ];
    });
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast, removeToast }}>
      {children}
      <div className="toast-list">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onRemove={removeToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
