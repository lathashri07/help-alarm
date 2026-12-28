import { createContext, useContext } from 'react';

export const FlowContext = createContext(null);

/** flow = { mode: 'signup' | 'reset', phone, token? } or null */
export function useFlow() {
  const value = useContext(FlowContext);
  if (!value) throw new Error('useFlow must be used inside <FlowProvider>.');
  return value;
}
