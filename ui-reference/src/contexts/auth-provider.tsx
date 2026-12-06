import {
  getCurrentUser,
  isUnauthorizedApiError,
  signIn as signInRequest,
  signInWithGoogle as signInWithGoogleRequest,
  signOut as signOutRequest,
  type AuthUser,
} from "@/services/auth-api";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AuthContext, type AuthStatus } from "./auth-context";

interface AuthState {
  user: AuthUser | null;
  status: AuthStatus;
  sessionUnavailable: boolean;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    status: "loading",
    sessionUnavailable: false,
  });
  const requestVersion = useRef(0);

  useEffect(() => {
    let active = true;
    const version = ++requestVersion.current;

    getCurrentUser()
      .then((user) => {
        if (!active || version !== requestVersion.current) return;
        setState({
          user,
          status: "authenticated",
          sessionUnavailable: false,
        });
      })
      .catch((error: unknown) => {
        if (!active || version !== requestVersion.current) return;
        setState({
          user: null,
          status: "guest",
          sessionUnavailable: !isUnauthorizedApiError(error),
        });
      });

    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(
    async (credentials: Parameters<typeof signInRequest>[0]) => {
      const user = await signInRequest(credentials);
      requestVersion.current += 1;
      setState({
        user,
        status: "authenticated",
        sessionUnavailable: false,
      });
    },
    [],
  );

  const signInWithGoogle = useCallback(
    async (credential: Parameters<typeof signInWithGoogleRequest>[0]) => {
      const user = await signInWithGoogleRequest(credential);
      requestVersion.current += 1;
      setState({
        user,
        status: "authenticated",
        sessionUnavailable: false,
      });
    },
    [],
  );

  const signOut = useCallback(async () => {
    await signOutRequest();
    requestVersion.current += 1;
    setState({
      user: null,
      status: "guest",
      sessionUnavailable: false,
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user: state.user,
        status: state.status,
        sessionUnavailable: state.sessionUnavailable,
        signIn,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
