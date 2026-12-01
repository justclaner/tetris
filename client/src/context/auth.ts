import { createContext, useContext } from "react";

import type { AuthUser } from "../api/auth";

export type AuthState =
  | { status: "loading" }
  | { status: "authenticated"; user: AuthUser }
  | { status: "guest" }
  | { status: "anonymous" };

export interface AuthContextValue {
  state: AuthState;
  refresh: () => Promise<void>; // rechecks cookie
  playAsGuest: () => void;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }

  return context;
};
