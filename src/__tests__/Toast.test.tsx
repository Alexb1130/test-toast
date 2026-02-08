import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ToastProvider, useToast } from '../context/ToastContext';

/** Вспомогательный компонент для вызова тостов из тестов */
const TestApp = ({ duration = 3000 }: { duration?: number }) => {
  const { addToast } = useToast();
  return (
    <button
      onClick={() =>
        addToast({ message: 'Test', type: 'success', duration })
      }
    >
      Add Toast
    </button>
  );
};

const renderApp = (duration?: number) =>
  render(
    <ToastProvider>
      <TestApp duration={duration} />
    </ToastProvider>,
  );

describe('Toast System', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  // ---- Smart Timer: пауза при наведении ----
  it('должен приостановить таймер при mouseEnter и продолжить при mouseLeave', () => {
    renderApp(3000);

    // Добавляем тост
    act(() => {
      fireEvent.click(screen.getByText('Add Toast'));
    });

    const toastEl = screen.getByText('Test').closest('.toast')!;
    expect(toastEl).toBeInTheDocument();

    // Прошло 2 секунды из 3
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByText('Test')).toBeInTheDocument();

    // Наводим курсор — таймер на паузе
    fireEvent.mouseEnter(toastEl);

    // Проходит ещё 5 секунд, но тост должен остаться (таймер на паузе)
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText('Test')).toBeInTheDocument();

    // Убираем курсор — таймер продолжает с 1 оставшейся секунды
    fireEvent.mouseLeave(toastEl);

    // Осталась 1 сек + 300мс анимация исчезновения
    act(() => {
      vi.advanceTimersByTime(1300);
    });
    expect(screen.queryByText('Test')).not.toBeInTheDocument();
  });

  // ---- Дедупликация: один тост, а не два ----
  it('не должен создавать дубликат — вместо этого сбрасывает таймер', () => {
    renderApp(3000);

    // Добавляем тост дважды
    act(() => {
      fireEvent.click(screen.getByText('Add Toast'));
    });
    act(() => {
      fireEvent.click(screen.getByText('Add Toast'));
    });

    // На экране должен быть только 1 тост
    expect(screen.getAllByText('Test')).toHaveLength(1);
  });

  // ---- Сброс таймера при дедупликации ----
  it('должен сбросить таймер при повторном вызове того же тоста', () => {
    renderApp(3000);

    act(() => {
      fireEvent.click(screen.getByText('Add Toast'));
    });

    // Прошло 2 сек
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    // Дубликат — таймер сбрасывается в начало (ещё 3 сек)
    act(() => {
      fireEvent.click(screen.getByText('Add Toast'));
    });

    // Проходит 2 сек после сброса — тост должен быть на месте
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByText('Test')).toBeInTheDocument();

    // Ещё 1 сек + 300мс анимация — тост исчезает
    act(() => {
      vi.advanceTimersByTime(1300);
    });
    expect(screen.queryByText('Test')).not.toBeInTheDocument();
  });

  // ---- Автоудаление по таймеру ----
  it('должен автоматически удалить тост после duration', () => {
    renderApp(3000);

    act(() => {
      fireEvent.click(screen.getByText('Add Toast'));
    });
    expect(screen.getByText('Test')).toBeInTheDocument();

    // duration (3 сек) + анимация (300мс)
    act(() => {
      vi.advanceTimersByTime(3300);
    });
    expect(screen.queryByText('Test')).not.toBeInTheDocument();
  });
});
