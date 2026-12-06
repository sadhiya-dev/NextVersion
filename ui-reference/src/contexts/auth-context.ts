import type {
  AuthCredentials,
  AuthUser,
  GoogleCredential,
} from "@/services/auth-api";
import { createContext } from "react";

export type AuthStatus = "loading" | "authenticated" | "guest";

export interface AuthContextValue {
  user: AuthUser | null;
  status: AuthStatus;
  sessionUnavailable: boolean;
  signIn: (credentials: AuthCredentials) => Promise<void>;
  signInWithGoogle: (credential: GoogleCredential) => Promise<void>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
