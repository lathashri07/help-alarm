import { useCallback, useMemo, useState } from 'react';
import { FlowContext } from './flow-context.js';

export function FlowProvider({ children }) {
  const [flow, setFlow] = useState(null);
  const updateFlow = useCallback((patch) => setFlow((f) => ({ ...f, ...patch })), []);
  const clearFlow = useCallback(() => setFlow(null), []);
  const value = useMemo(
    () => ({ flow, setFlow, updateFlow, clearFlow }),
    [flow, updateFlow, clearFlow],
  );
  return <FlowContext.Provider value={value}>{children}</FlowContext.Provider>;
}
