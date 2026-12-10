import { createContext, useCallback, useEffect, useMemo, useReducer } from 'react';
import * as authService from '../services/authService.js';
import { setUnauthorizedHandler } from '../services/api.js';

export const AuthContext = createContext(null);

const initialState = { status: 'loading', user: null }; // loading | authenticated | unauthenticated

function reducer(state, action) {
  switch (action.type) {
    case 'SET_USER':
      return { status: 'authenticated', user: action.user };
    case 'CLEAR':
      return { status: 'unauthenticated', user: null };
    default:
      return state;
  }
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  // On first load, ask the server who we are. The cookie is httpOnly, so JS can't check it directly.
  useEffect(() => {
    let active = true;
    authService
      .me()
      .then((user) => active && dispatch({ type: 'SET_USER', user }))
      .catch(() => active && dispatch({ type: 'CLEAR' }));
    setUnauthorizedHandler(() => dispatch({ type: 'CLEAR' }));
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const user = await authService.login(credentials);
    dispatch({ type: 'SET_USER', user });
    return user;
  }, []);

  const register = useCallback(async (details) => {
    const user = await authService.register(details);
    dispatch({ type: 'SET_USER', user });
    return user;
  }, []);

  const updateProfile = useCallback(async (changes) => {
    const user = await authService.updateMe(changes);
    dispatch({ type: 'SET_USER', user });
    return user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      dispatch({ type: 'CLEAR' }); // clear local state even if the request failed
    }
  }, []);

  const value = useMemo(
    () => ({ ...state, login, register, logout, updateProfile }),
    [state, login, register, logout, updateProfile]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
