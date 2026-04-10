'use client';

import React, { createContext, useContext, useEffect, useReducer } from 'react';
import { useRouter } from 'next/navigation';
import api from '../lib/api';

const AuthContext = createContext();

const initialState = { user: null, isAuthenticated: false, isLoading: true, error: null };
const ACTIONS = { LOADING: 'LOADING', SUCCESS: 'SUCCESS', FAILURE: 'FAILURE', LOGOUT: 'LOGOUT', SET_USER: 'SET_USER' };

function reducer(state, action) {
  switch (action.type) {
    case ACTIONS.LOADING: return { ...state, isLoading: true, error: null };
    case ACTIONS.SUCCESS: return { ...state, isLoading: false, user: action.payload?.user ?? null, isAuthenticated: !!action.payload?.user, error: null };
    case ACTIONS.FAILURE: return { ...state, isLoading: false, user: null, isAuthenticated: false, error: action.payload || null };
    case ACTIONS.LOGOUT: return { user: null, isAuthenticated: false, isLoading: false, error: null };
    case ACTIONS.SET_USER: return { ...state, user: action.payload, isAuthenticated: !!action.payload };
    default: return state;
  }
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const router = useRouter();

  const checkAuth = async () => {
    dispatch({ type: ACTIONS.LOADING });
    try {
      const { data } = await api.get('/auth/check-auth');
      if (data?.success) {
        dispatch({ type: ACTIONS.SUCCESS, payload: { user: data.user } });
        return { success: true, user: data.user };
      }
      dispatch({ type: ACTIONS.FAILURE, payload: null });
      return { success: false };
    } catch (err) {
      dispatch({ type: ACTIONS.FAILURE, payload: null });
      return { success: false };
    }
  };

  const register = async (userData) => {
    dispatch({ type: ACTIONS.LOADING });
    try {
      const res = await api.post('/auth/register', userData);
      return res.data;
    } catch (err) {
      const payload = err.response?.data || { message: 'Registration failed' };
      dispatch({ type: ACTIONS.FAILURE, payload });
      return payload;
    }
  };

  const login = async (credentials) => {
    dispatch({ type: ACTIONS.LOADING });
    try {
      const { data } = await api.post('/auth/login', credentials);
      if (data?.success) {
        dispatch({ type: ACTIONS.SUCCESS, payload: { user: data.user } });
        if (data.user.role === 'admin') router.push('/admin');
        else router.push('/upload');
        return { success: true, user: data.user };
      }
      dispatch({ type: ACTIONS.FAILURE, payload: data });
      return { success: false, ...data };
    } catch (err) {
      const payload = err.response?.data || { message: 'Login failed' };
      dispatch({ type: ACTIONS.FAILURE, payload });
      return { success: false, ...payload };
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      console.error('Logout failed', err);
    }
    dispatch({ type: ACTIONS.LOGOUT });
    router.push('/login');
  };

  const setUser = (nextUser) => {
    const resolvedUser = typeof nextUser === 'function' ? nextUser(state.user) : nextUser;
    dispatch({ type: ACTIONS.SET_USER, payload: resolvedUser });
  };

  useEffect(() => {
    checkAuth();
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, register, login, logout, checkAuth, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
