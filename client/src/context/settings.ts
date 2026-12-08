import { createContext, useContext } from "react";

import type { Controls } from "../game/controls";

export interface SettingsContextValue {
  controls: Controls; // defaults for guests and while loading
  saveControls: (controls: Controls) => Promise<void>; // rejects on errors
}

export const SettingsContext = createContext<SettingsContextValue | null>(null);

export const useSettings = (): SettingsContextValue => {
  const context = useContext(SettingsContext);
  if (context === null) {
    throw new Error("useSettings must be used inside <SettingsProvider>");
  }

  return context;
};
