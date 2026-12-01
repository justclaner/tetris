import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { AuthContext, type AuthContextValue, type AuthState } from "./auth";

import { fetchCurrentUser, logoutUser } from "../api/auth";
import { handleApiError } from "../utils/helper";

const GUEST_LOCAL_STORAGE_KEY = "tetris_guest";

const readGuestFlag = (): boolean => {
  try {
    return localStorage.getItem(GUEST_LOCAL_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
};

// If this fails, then localStorage may be unavailable (e.g. private mode)
// The guest flag just won't persist.
const writeGuestFlag = (isGuest: boolean): void => {
  try {
    if (isGuest) {
      localStorage.setItem(GUEST_LOCAL_STORAGE_KEY, "true");
    } else {
      localStorage.removeItem(GUEST_LOCAL_STORAGE_KEY);
    }
  } catch {}
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<AuthState>({ status: "loading" });

  // Prefer a valid auth cookie over the guest flag
  const refresh = useCallback(async () => {
    try {
      const user = await fetchCurrentUser();
      writeGuestFlag(false);
      setState({ status: "authenticated", user });
    } catch (error: unknown) {
      const parsedError = handleApiError(error);
      if (parsedError.status !== 401) {
        console.error(parsedError.status, parsedError.message);
      }
      setState(readGuestFlag() ? { status: "guest" } : { status: "anonymous" });
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const playAsGuest = useCallback(() => {
    writeGuestFlag(true);
    setState({ status: "guest" });
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
      writeGuestFlag(false);
      setState({ status: "anonymous" });
    } catch (error: unknown) {
      const parsedError = handleApiError(error);
      console.error(parsedError.status, parsedError.message);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ state, refresh, playAsGuest, logout }),
    [state, refresh, playAsGuest, logout],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
};
