import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { IS_COMING_SOON } from '../config/launch';

interface ComingSoonContextType {
  isComingSoon: boolean;
  isOpen: boolean;
  openComingSoonModal: () => void;
  closeComingSoonModal: () => void;
}

const ComingSoonContext = createContext<ComingSoonContextType>({
  isComingSoon: IS_COMING_SOON,
  isOpen: false,
  openComingSoonModal: () => {},
  closeComingSoonModal: () => {},
});

export function ComingSoonProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const openComingSoonModal = useCallback(() => {
    setIsOpen(true);
  }, []);

  const closeComingSoonModal = useCallback(() => {
    setIsOpen(false);
  }, []);

  return (
    <ComingSoonContext.Provider
      value={{
        isComingSoon: IS_COMING_SOON,
        isOpen,
        openComingSoonModal,
        closeComingSoonModal,
      }}
    >
      {children}
    </ComingSoonContext.Provider>
  );
}

export function useComingSoon() {
  return useContext(ComingSoonContext);
}
