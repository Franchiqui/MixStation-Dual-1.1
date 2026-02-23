import { useState, useEffect, useRef, useCallback } from 'react';

export interface UseDebounceOptions {
  delay?: number;
  leading?: boolean;
  trailing?: boolean;
  maxWait?: number;
}

export function useDebounce<T extends (...args: any[]) => any>(
  callback: T,
  options: UseDebounceOptions = {}
): (...args: Parameters<T>) => void {
  const {
    delay = 300,
    leading = false,
    trailing = true,
    maxWait,
  } = options;

  const callbackRef = useRef(callback);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const maxTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastCallTimeRef = useRef<number | null>(null);
  const pendingArgsRef = useRef<Parameters<T> | null>(null);
  const isLeadingCallRef = useRef(false);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  const clearTimeouts = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (maxTimeoutRef.current) {
      clearTimeout(maxTimeoutRef.current);
      maxTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    return clearTimeouts;
  }, [clearTimeouts]);

  const debouncedFunction = useCallback((...args: Parameters<T>) => {
    const now = Date.now();
    pendingArgsRef.current = args;

    const shouldCallLeading = leading && !isLeadingCallRef.current;
    
    if (shouldCallLeading) {
      isLeadingCallRef.current = true;
      callbackRef.current(...args);
    }

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    if (maxWait && !maxTimeoutRef.current && lastCallTimeRef.current) {
      const timeSinceLastCall = now - lastCallTimeRef.current;
      if (timeSinceLastCall >= maxWait) {
        clearTimeouts();
        if (trailing && pendingArgsRef.current) {
          callbackRef.current(...pendingArgsRef.current);
        }
        pendingArgsRef.current = null;
        isLeadingCallRef.current = false;
        return;
      }

      maxTimeoutRef.current = setTimeout(() => {
        if (pendingArgsRef.current && trailing) {
          callbackRef.current(...pendingArgsRef.current);
        }
        clearTimeouts();
        pendingArgsRef.current = null;
        isLeadingCallRef.current = false;
      }, maxWait - timeSinceLastCall);
    }

    timeoutRef.current = setTimeout(() => {
      if (pendingArgsRef.current && trailing) {
        callbackRef.current(...pendingArgsRef.current);
      }
      clearTimeouts();
      pendingArgsRef.current = null;
      isLeadingCallRef.current = false;
    }, delay);

    lastCallTimeRef.current = now;
  }, [delay, leading, trailing, maxWait, clearTimeouts]);

  return debouncedFunction;
}

export function useDebouncedValue<T>(value: T, delay: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
}

export function useDebouncedCallback<T extends (...args: any[]) => any>(
  callback: T,
  delay: number = 300,
  options?: Omit<UseDebounceOptions, 'delay'>
) {
  return useDebounce(callback, { delay, ...options });
}