'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

type StorageValue<T> = T | null;
type SetStorageValue<T> = (value: T | ((prev: T | null) => T | null)) => void;
type RemoveStorageValue = () => void;

interface UseLocalStorageOptions<T> {
  serializer?: (value: T) => string;
  deserializer?: (value: string) => T;
  onError?: (error: Error) => void;
}

interface UseLocalStorageReturn<T> {
  value: StorageValue<T>;
  setValue: SetStorageValue<T>;
  removeValue: RemoveStorageValue;
  isPersistent: boolean;
}

const defaultSerializer = <T>(value: T): string => {
  try {
    return JSON.stringify(value);
  } catch (error) {
    throw new Error(`Failed to serialize value: ${error}`);
  }
};

const defaultDeserializer = <T>(value: string): T => {
  try {
    return JSON.parse(value) as T;
  } catch (error) {
    throw new Error(`Failed to deserialize value: ${error}`);
  }
};

const STORAGE_EVENT = 'storage';

export function useLocalStorage<T>(
  key: string,
  initialValue?: T,
  options: UseLocalStorageOptions<T> = {}
): UseLocalStorageReturn<T> {
  const {
    serializer = defaultSerializer,
    deserializer = defaultDeserializer,
    onError
  } = options;

  const [storedValue, setStoredValue] = useState<StorageValue<T>>(() => {
    if (typeof window === 'undefined') {
      return initialValue ?? null;
    }

    try {
      const item = window.localStorage.getItem(key);
      return item ? deserializer(item) : (initialValue ?? null);
    } catch (error) {
      onError?.(error as Error);
      return initialValue ?? null;
    }
  });

  const [isPersistent, setIsPersistent] = useState(true);
  const initialValueRef = useRef(initialValue);
  const keyRef = useRef(key);

  const setValue: SetStorageValue<T> = useCallback((value) => {
    if (typeof window === 'undefined') {
      console.warn('localStorage is not available in this environment');
      return;
    }

    try {
      const valueToStore = value instanceof Function 
        ? value(storedValue)
        : value;

      setStoredValue(valueToStore);

      if (valueToStore === null) {
        window.localStorage.removeItem(keyRef.current);
      } else {
        window.localStorage.setItem(
          keyRef.current,
          serializer(valueToStore)
        );
      }

      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch (error) {
      onError?.(error as Error);
      setIsPersistent(false);
    }
  }, [storedValue, serializer, onError]);

  const removeValue = useCallback(() => {
    if (typeof window === 'undefined') return;

    try {
      window.localStorage.removeItem(keyRef.current);
      setStoredValue(null);
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch (error) {
      onError?.(error as Error);
      setIsPersistent(false);
    }
  }, [onError]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === keyRef.current) {
        try {
          const newValue = event.newValue 
            ? deserializer(event.newValue)
            : initialValueRef.current ?? null;
          setStoredValue(newValue);
        } catch (error) {
          onError?.(error as Error);
        }
      }
    };

    const handleGlobalStorageChange = () => {
      try {
        const item = window.localStorage.getItem(keyRef.current);
        const newValue = item 
          ? deserializer(item)
          : initialValueRef.current ?? null;
        setStoredValue(newValue);
      } catch (error) {
        onError?.(error as Error);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener(STORAGE_EVENT, handleGlobalStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener(STORAGE_EVENT, handleGlobalStorageChange);
    };
  }, [deserializer, onError]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      window.localStorage.setItem('test-persistence', 'test');
      window.localStorage.removeItem('test-persistence');
      setIsPersistent(true);
    } catch (error) {
      setIsPersistent(false);
      onError?.(error as Error);
    }
  }, [onError]);

  return {
    value: storedValue,
    setValue,
    removeValue,
    isPersistent
  };
}

export function useLocalStorageArray<T>(
  key: string,
  initialArray: T[] = [],
  options?: UseLocalStorageOptions<T[]>
) {
  const { value, setValue, removeValue, isPersistent } = useLocalStorage<T[]>(
    key,
    initialArray,
    options
  );

  const addItem = useCallback((item: T) => {
    setValue(prev => prev ? [...prev, item] : [item]);
  }, [setValue]);

  const removeItem = useCallback((index: number) => {
    setValue(prev => prev?.filter((_, i) => i !== index) ?? []);
  }, [setValue]);

  const updateItem = useCallback((index: number, item: T) => {
    setValue(prev => prev?.map((existing, i) => i === index ? item : existing) ?? []);
  }, [setValue]);

  const clearAll = useCallback(() => {
    setValue([]);
  }, [setValue]);

  return {
    items: value ?? [],
    addItem,
    removeItem,
    updateItem,
    clearAll,
    setItems: setValue,
    removeAll: removeValue,
    isPersistent
  };
}

export function useLocalStorageObject<T extends Record<string, any>>(
  key: string,
  initialObject: T = {} as T,
  options?: UseLocalStorageOptions<T>
) {
  const { value, setValue, removeValue, isPersistent } = useLocalStorage<T>(
    key,
    initialObject,
    options
  );

  const updateField = useCallback(<K extends keyof T>(field: K, fieldValue: T[K]) => {
    setValue(prev => prev ? { ...prev, [field]: fieldValue } : { [field]: fieldValue } as T);
  }, [setValue]);

  const removeField = useCallback((field: keyof T) => {
    setValue(prev => {
      if (!prev) return null;
      const newObj = { ...prev };
      delete newObj[field];
      return Object.keys(newObj).length > 0 ? newObj : null;
    });
  }, [setValue]);

  const mergeObject = useCallback((partialObject: Partial<T>) => {
    setValue(prev => prev ? { ...prev, ...partialObject } : partialObject as T);
  }, [setValue]);

  return {
    object: value ?? {} as T,
    updateField,
    removeField,
    mergeObject,
    setObject: setValue,
    removeObject: removeValue,
    isPersistent
  };
}