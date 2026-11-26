import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react';
import { Box, CircularProgress } from '@mui/material';
import { apiErrorMessage, GUEST_TOKEN_KEY, TOKEN_KEY } from '../services/apiClient';
import { authService, type RegisterInput } from '../services/auth.service';
import type { AuthUser, Permission, Role } from '../types';

type State = { user: AuthUser | null; token: string | null; initializing: boolean };
type Action =
  | { type: 'INIT_SUCCESS'; user: AuthUser }
  | { type: 'INIT_FAILURE' }
  | { type: 'LOGIN'; token: string; user: AuthUser }
  | { type: 'USER_UPDATED'; user: AuthUser }
  | { type: 'LOGOUT' };

type AuthContextValue = State & {
  login: (email: string, password: string) => Promise<void>;
  signup: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasPermission: (permission: Permission) => boolean;
  hasRole: (...roles: Role[]) => boolean;
};

const savedToken = localStorage.getItem(TOKEN_KEY);
const initialState: State = { user: null, token: savedToken, initializing: true };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'INIT_SUCCESS':
      return { ...state, user: action.user, initializing: false };
    case 'INIT_FAILURE':
      return { user: null, token: null, initializing: false };
    case 'LOGIN':
      return { user: action.user, token: action.token, initializing: false };
    case 'USER_UPDATED':
      return { ...state, user: action.user };
    case 'LOGOUT':
      return { user: null, token: null, initializing: false };
  }
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  useEffect(() => {
    let active = true;

    if (state.token) {
      authService
        .me()
        .then((response) => {
          if (active) dispatch({ type: 'INIT_SUCCESS', user: response.data });
        })
        .catch(() => {
          localStorage.removeItem(TOKEN_KEY);
          if (active) dispatch({ type: 'INIT_FAILURE' });
        });
    } else {
      // Public browsing uses a read-only guest token so every view shows real demo data.
      const ensureGuestToken = async () => {
        if (!localStorage.getItem(GUEST_TOKEN_KEY)) {
          try {
            const response = await authService.guest();
            if (active) localStorage.setItem(GUEST_TOKEN_KEY, response.data.token);
          } catch {
            // If the API is unavailable, views fall back to their own empty/error states.
          }
        }
        if (active) dispatch({ type: 'INIT_FAILURE' });
      };
      void ensureGuestToken();
    }

    return () => {
      active = false;
    };
  }, [state.token]);

  useEffect(() => {
    const onUnauthorized = () => dispatch({ type: 'LOGOUT' });
    window.addEventListener('hrms:unauthorized', onUnauthorized);
    return () => window.removeEventListener('hrms:unauthorized', onUnauthorized);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const response = await authService.login(email, password);
      localStorage.setItem(TOKEN_KEY, response.data.token);
      dispatch({ type: 'LOGIN', token: response.data.token, user: response.data.user });
    } catch (error) {
      throw new Error(apiErrorMessage(error, 'Unable to sign in'), { cause: error });
    }
  }, []);

  const signup = useCallback(async (input: RegisterInput) => {
    try {
      const response = await authService.register(input);
      localStorage.setItem(TOKEN_KEY, response.data.token);
      dispatch({ type: 'LOGIN', token: response.data.token, user: response.data.user });
    } catch (error) {
      throw new Error(apiErrorMessage(error, 'Unable to create account'), { cause: error });
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Signing out locally should still work if the API is unreachable.
    } finally {
      localStorage.removeItem(TOKEN_KEY);
      if (!localStorage.getItem(GUEST_TOKEN_KEY)) {
        try {
          const response = await authService.guest();
          localStorage.setItem(GUEST_TOKEN_KEY, response.data.token);
        } catch {
          // Guest browsing will retry on the next load.
        }
      }
      dispatch({ type: 'LOGOUT' });
    }
  }, []);

  const refreshUser = useCallback(async () => {
    if (!state.token) return;
    const response = await authService.me();
    dispatch({ type: 'USER_UPDATED', user: response.data });
  }, [state.token]);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      login,
      signup,
      logout,
      refreshUser,
      // Guests can browse every demo view; the API enforces read-only access.
      hasPermission: (permission) => !state.user || state.user.permissions.includes(permission),
      hasRole: (...roles) => !state.user || roles.includes(state.user.role),
    }),
    [state, login, signup, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Waits for the guest/real session to resolve before rendering routed views. */
export function AuthReady({ children }: { children: ReactNode }) {
  const { initializing } = useAuth();
  if (initializing) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }
  return <>{children}</>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
