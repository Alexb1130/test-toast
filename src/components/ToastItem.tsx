import { useEffect, useRef, useState, useCallback } from 'react';
import type { Toast } from '../types/types';

const DEFAULT_DURATION = 3000;

interface ToastItemProps {
  toast: Toast;
  onRemove: (id: string) => void;
}

export const ToastItem = ({ toast, onRemove }: ToastItemProps) => {
  const [isExiting, setIsExiting] = useState(false);

  const remainingRef = useRef(toast.duration ?? DEFAULT_DURATION);
  const startTimeRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const isPausedRef = useRef(false);
  const isRemovingRef = useRef(false);

  const handleRemove = useCallback(() => {
    if (isRemovingRef.current) return;
    isRemovingRef.current = true;
    setIsExiting(true);
    setTimeout(() => onRemove(toast.id), 300);
  }, [onRemove, toast.id]);

  const startTimer = useCallback(() => {
    startTimeRef.current = Date.now();
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(handleRemove, remainingRef.current);
  }, [handleRemove]);

  // Запуск / сброс таймера при монтировании или дедупликации (timerResetKey)
  useEffect(() => {
    isRemovingRef.current = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsExiting(false);
    remainingRef.current = toast.duration ?? DEFAULT_DURATION;

    if (!isPausedRef.current) {
      startTimer();
    }

    return () => clearTimeout(timerRef.current);
  }, [toast.timerResetKey, toast.duration, startTimer]);

  const handleMouseEnter = () => {
    isPausedRef.current = true;
    clearTimeout(timerRef.current);
    const elapsed = Date.now() - startTimeRef.current;
    remainingRef.current = Math.max(remainingRef.current - elapsed, 0);
  };

  const handleMouseLeave = () => {
    isPausedRef.current = false;
    startTimer();
  };

  return (
    <div
      className={`toast toast-${toast.type} ${isExiting ? 'toast-exit' : 'toast-enter'}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <span>{toast.message}</span>
      <button onClick={handleRemove}>×</button>
    </div>
  );
};
