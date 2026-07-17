// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useDebounce } from './useDebounce';

describe('useDebounce', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns the initial value immediately', () => {
    const { result } = renderHook(() => useDebounce('initial', 500));
    expect(result.current).toBe('initial');
  });

  it('does not update before delay expires', () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: 'initial', delay: 500 } },
    );

    rerender({ value: 'updated', delay: 500 });

    // Advance timer by 300ms — less than delay
    act(() => { vi.advanceTimersByTime(300); });

    expect(result.current).toBe('initial');
  });

  it('updates after delay expires', () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: 'initial', delay: 500 } },
    );

    rerender({ value: 'updated', delay: 500 });

    act(() => { vi.advanceTimersByTime(500); });

    expect(result.current).toBe('updated');
  });

  it('resets timer when value changes before delay expires', () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: 'a', delay: 500 } },
    );

    rerender({ value: 'b', delay: 500 });
    act(() => { vi.advanceTimersByTime(300); });

    rerender({ value: 'c', delay: 500 });
    act(() => { vi.advanceTimersByTime(300); }); // total 600ms but timer reset

    // Should still be 'a' since we haven't reached 500ms after last change
    expect(result.current).toBe('a');
  });

  it('updates to final value after debounce completes', () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: 'a', delay: 500 } },
    );

    rerender({ value: 'b', delay: 500 });
    act(() => { vi.advanceTimersByTime(300); });

    rerender({ value: 'final', delay: 500 });
    act(() => { vi.advanceTimersByTime(500); }); // full delay from last change

    expect(result.current).toBe('final');
  });

  it('works with number type', () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce<number>(value, delay),
      { initialProps: { value: 0, delay: 300 } },
    );

    rerender({ value: 42, delay: 300 });
    act(() => { vi.advanceTimersByTime(300); });

    expect(result.current).toBe(42);
  });

  it('works with object type', () => {
    const initial = { name: 'Alice' };
    const updated = { name: 'Bob' };

    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: initial, delay: 200 } },
    );

    rerender({ value: updated, delay: 200 });
    act(() => { vi.advanceTimersByTime(200); });

    expect(result.current).toEqual({ name: 'Bob' });
  });

  it('works with delay = 0', () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: 'old', delay: 0 } },
    );

    rerender({ value: 'new', delay: 0 });
    act(() => { vi.advanceTimersByTime(0); });

    expect(result.current).toBe('new');
  });

  it('clears timer on unmount (no memory leak)', () => {
    const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');

    const { unmount } = renderHook(() => useDebounce('value', 500));
    unmount();

    expect(clearTimeoutSpy).toHaveBeenCalled();
    clearTimeoutSpy.mockRestore();
  });
});
