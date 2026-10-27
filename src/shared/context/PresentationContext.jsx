import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

const PresentationContext = createContext(null);

export function PresentationProvider({ children }) {
  const [presentMode, setPresentMode] = useState(false);

  // Tutup mode presentasi saat tombol Escape ditekan
  useEffect(() => {
    if (!presentMode) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setPresentMode(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [presentMode]);

  const togglePresentMode = useCallback(() => {
    setPresentMode((v) => !v);
  }, []);

  return (
    <PresentationContext.Provider
      value={{
        presentMode,
        setPresentMode,
        togglePresentMode,
      }}
    >
      {children}
    </PresentationContext.Provider>
  );
}

export function usePresentation() {
  const context = useContext(PresentationContext);
  if (!context) {
    return {
      presentMode: false,
      setPresentMode: () => {},
      togglePresentMode: () => {},
    };
  }
  return context;
}
