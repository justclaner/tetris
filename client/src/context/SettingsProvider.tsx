import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useAuth } from "./auth";
import { SettingsContext, type SettingsContextValue } from "./settings";

import { fetchSettings, saveSettings } from "../api/settings";
import { type Controls, DEFAULT_CONTROLS } from "../game/controls";
import { handleApiError } from "../utils/helper";

interface LoadedSettings {
  userId: string;
  controls: Controls;
}

export const SettingsProvider = ({ children }: { children: ReactNode }) => {
  const { state } = useAuth();
  const userId = state.status === "authenticated" ? state.user._id : null;
  const [loaded, setLoaded] = useState<LoadedSettings | null>(null);

  useEffect(() => {
    if (userId === null) {
      return;
    }

    let cancelled = false;
    fetchSettings()
      .then((settings) => {
        if (!cancelled) {
          setLoaded({ userId, controls: settings.controls });
        }
      })
      .catch((error: unknown) => {
        const parsedError = handleApiError(error);
        console.error(parsedError.status, parsedError.message);
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const saveControls = useCallback(
    async (controls: Controls) => {
      if (userId === null) {
        throw new Error("Log in to save settings");
      }
      const saved = await saveSettings({ controls });
      setLoaded({ userId, controls: saved.controls });
    },
    [userId],
  );

  const controls =
    userId !== null && loaded?.userId === userId
      ? loaded.controls
      : DEFAULT_CONTROLS;

  const value = useMemo<SettingsContextValue>(
    () => ({ controls, saveControls }),
    [controls, saveControls],
  );

  return <SettingsContext value={value}>{children}</SettingsContext>;
};
