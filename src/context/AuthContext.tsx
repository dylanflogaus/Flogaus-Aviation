import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  getSession,
  login,
  logout,
  register,
} from "../lib/api";
import { isPilotDashboardEnabled } from "../lib/features";
import type { Profile, User } from "../types/dashboard";

type AuthContextValue = {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  authError: string | null;
  refresh: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

type AuthProviderProps = {
  children: ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const applySession = useCallback(
    (authenticated: boolean, nextUser?: User, nextProfile?: Profile) => {
      if (authenticated && nextUser && nextProfile) {
        setUser(nextUser);
        setProfile(nextProfile);
      } else {
        setUser(null);
        setProfile(null);
      }
    },
    [],
  );

  const refresh = useCallback(async () => {
    if (!isPilotDashboardEnabled) {
      setUser(null);
      setProfile(null);
      setLoading(false);
      return;
    }

    setAuthError(null);
    try {
      const response = await getSession();
      applySession(
        response.authenticated,
        response.user,
        response.profile,
      );
    } catch (error) {
      setUser(null);
      setProfile(null);
      setAuthError(
        error instanceof Error
          ? error.message
          : "The account service is temporarily unavailable.",
      );
    } finally {
      setLoading(false);
    }
  }, [applySession]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!isPilotDashboardEnabled) {
        throw new Error("The pilot dashboard is not enabled.");
      }
      setAuthError(null);
      const response = await login(email, password);
      applySession(response.authenticated, response.user, response.profile);
    },
    [applySession],
  );

  const signUp = useCallback(
    async (payload: {
      firstName: string;
      lastName: string;
      email: string;
      password: string;
    }) => {
      if (!isPilotDashboardEnabled) {
        throw new Error("The pilot dashboard is not enabled.");
      }
      setAuthError(null);
      const response = await register(payload);
      applySession(response.authenticated, response.user, response.profile);
    },
    [applySession],
  );

  const signOut = useCallback(async () => {
    if (!isPilotDashboardEnabled) {
      setUser(null);
      setProfile(null);
      return;
    }
    try {
      await logout();
    } finally {
      setUser(null);
      setProfile(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      profile,
      loading,
      authError,
      refresh,
      signIn,
      signUp,
      signOut,
    }),
    [
      user,
      profile,
      loading,
      authError,
      refresh,
      signIn,
      signUp,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
