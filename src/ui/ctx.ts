import { createContext, useContext, useEffect, useState } from 'react';
import type { Action, GameState } from '../engine/types';

export interface Ctx {
  state: GameState;
  dispatch: (a: Action) => void;
  t: (key: string, params?: Record<string, string>) => string;
}

export const GameCtx = createContext<Ctx>(null as unknown as Ctx);
export const useGame = () => useContext(GameCtx);

export function useMedia(query: string): boolean {
  const [m, setM] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return m;
}
