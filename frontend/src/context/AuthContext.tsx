import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { performTokenRefresh, setAccessToken, setOnUnauthorized } from '../api/client';
import { authApi, preferenceApi } from '../services/api';
import type { TaskView, ThemeMode, User, UserPreference, WeekStartDay } from '../types';

const THEME_HINT_KEY = 'mydaily_theme_hint';
const HAS_SESSION_KEY = 'mydaily_has_session';

function setSessionHint(active: boolean) {
  try {
    if (active) {
      localStorage.setItem(HAS_SESSION_KEY, '1');
    } else {
      localStorage.removeItem(HAS_SESSION_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function hasSessionHint(): boolean {
  try {
    return localStorage.getItem(HAS_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function applyThemeToDom(theme: ThemeMode) {
  const root = document.documentElement;
  if (theme === 'DARK') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.setAttribute('data-theme', theme);
  try {
    localStorage.setItem(THEME_HINT_KEY, theme);
  } catch {
    // ignore storage errors
  }
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  theme: ThemeMode;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  toggleTheme: () => Promise<void>;
  setTheme: (theme: ThemeMode) => Promise<void>;
  updatePreferences: (payload: {
    theme?: ThemeMode;
    weekStartsOn?: WeekStartDay;
    defaultTaskView?: TaskView;
  }) => Promise<UserPreference>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  // Only show the startup spinner when the user previously signed in on this browser.
  // First-time / logged-out visitors see the Landing Page in 0ms!
  const [loading, setLoading] = useState(() => hasSessionHint());
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem(THEME_HINT_KEY) === 'DARK' ? 'DARK' : 'LIGHT';
    } catch {
      return 'LIGHT';
    }
  });

  const syncUser = useCallback((nextUser: User | null) => {
    setUser(nextUser);
    setSessionHint(Boolean(nextUser));
    if (nextUser?.preferences?.theme) {
      setThemeState(nextUser.preferences.theme);
      applyThemeToDom(nextUser.preferences.theme);
    }
  }, []);

  useEffect(() => {
    setOnUnauthorized(() => {
      setAccessToken(null);
      setSessionHint(false);
      setUser(null);
    });

    // If this browser has never signed in (or logged out), render immediately
    // and silently ping /health in the background to wake Render ahead of login.
    if (!hasSessionHint()) {
      const base = import.meta.env.VITE_API_BASE_URL || '/api';
      fetch(`${base}/health`, { method: 'GET' }).catch(() => {});
      setLoading(false);
      return;
    }

    let mounted = true;
    performTokenRefresh()
      .then((data) => {
        if (!mounted) return;
        if (data?.user) {
          syncUser(data.user);
        } else {
          setSessionHint(false);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [syncUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await authApi.login({ email, password });
      setAccessToken(res.accessToken);
      syncUser(res.user);
    },
    [syncUser]
  );

  const register = useCallback(
    async (fullName: string, email: string, password: string) => {
      const res = await authApi.register({ fullName, email, password });
      setAccessToken(res.accessToken);
      syncUser(res.user);
    },
    [syncUser]
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setAccessToken(null);
      setSessionHint(false);
      setUser(null);
    }
  }, []);

  const setTheme = useCallback(
    async (nextTheme: ThemeMode) => {
      const previousTheme = theme;
      setThemeState(nextTheme);
      applyThemeToDom(nextTheme);

      if (user) {
        try {
          const updatedPref = await preferenceApi.setTheme(nextTheme);
          setUser((prev) => (prev ? { ...prev, preferences: updatedPref } : prev));
        } catch (err) {
          setThemeState(previousTheme);
          applyThemeToDom(previousTheme);
          throw err;
        }
      }
    },
    [theme, user]
  );

  const toggleTheme = useCallback(async () => {
    await setTheme(theme === 'DARK' ? 'LIGHT' : 'DARK');
  }, [theme, setTheme]);

  const updatePreferences = useCallback(
    async (payload: { theme?: ThemeMode; weekStartsOn?: WeekStartDay; defaultTaskView?: TaskView }) => {
      const updated = await preferenceApi.update(payload);
      setUser((prev) => (prev ? { ...prev, preferences: updated } : prev));
      setThemeState(updated.theme);
      applyThemeToDom(updated.theme);
      return updated;
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        theme,
        login,
        register,
        logout,
        toggleTheme,
        setTheme,
        updatePreferences,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
