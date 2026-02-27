import React, { createContext, useContext, ReactNode } from 'react';
import { useLiveLocationSharing } from '../hooks/useLiveLocationSharing';

type LiveLocationContextType = { sharing: boolean; error: string | null };

const LiveLocationContext = createContext<LiveLocationContextType>({ sharing: false, error: null });

export function LiveLocationProvider({ children }: { children: ReactNode }) {
  const value = useLiveLocationSharing();
  return (
    <LiveLocationContext.Provider value={value}>
      {children}
    </LiveLocationContext.Provider>
  );
}

export function useLiveLocation() {
  return useContext(LiveLocationContext);
}
