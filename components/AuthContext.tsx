
"use client";

import { createContext, useContext } from "react";

export interface AuthContextValue {
  username: string;
  isAdmin: boolean;
  isLoggedIn: boolean;
  signOut: () => void;
}

export const AuthContext = createContext<AuthContextValue>({
  username: "User",
  isAdmin: false,
  isLoggedIn: false,
  signOut: () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}
