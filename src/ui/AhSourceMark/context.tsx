import React from 'react';
import type { AhMarkSourceContextValue } from './types';

const AhMarkSourceContext = React.createContext<AhMarkSourceContextValue | null>(null);

export type AhMarkSourceProviderProps = {
  value: AhMarkSourceContextValue;
  children?: React.ReactNode;
};

export const AhMarkSourceProvider: React.FC<AhMarkSourceProviderProps> = ({ value, children }) => {
  return <AhMarkSourceContext.Provider value={value}>{children}</AhMarkSourceContext.Provider>;
};

export function useAhMarkSource() {
  return React.useContext(AhMarkSourceContext);
}
