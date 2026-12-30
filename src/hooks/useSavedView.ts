import { useCallback, useState } from 'react';

/** Açık bölümü tarayıcı sekmesi boyunca hatırlar; sayfa yenilenince aynı yerde kalınır, yeni açılışta baştan başlanır. */
export const useSavedView = <T extends string>(key: string, options: readonly T[]): [T, (view: T) => void] => {
  const [view, setView] = useState<T>(() => {
    const saved = sessionStorage.getItem(key);
    return options.find((option) => option === saved) ?? options[0];
  });
  const change = useCallback(
    (next: T) => {
      sessionStorage.setItem(key, next);
      setView(next);
    },
    [key]
  );
  return [view, change];
};
