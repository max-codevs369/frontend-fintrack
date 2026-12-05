import { createContext, useContext } from 'react';

export const UIContext = createContext({ hide: false, money: (v) => String(v) });

export function useUI() {
  return useContext(UIContext);
}
