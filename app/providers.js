"use client";
import { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  currentUser,
  subscribe,
  initData,
  login as doLogin,
  signup as doSignup,
  logout as doLogout,
} from "@/lib/store";

const AppCtx = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [tick, setTick] = useState(0);

  const refresh = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    const unsub = subscribe(() => {
      setUser(currentUser());
      setTick((t) => t + 1);
    });
    const finish = () => {
      if (cancelled) return;
      setUser(currentUser());
      setReady(true);
    };
    // Never let a backend hiccup block the UI: show it ready after 4s regardless.
    const safety = setTimeout(finish, 4000);
    Promise.resolve()
      .then(() => initData())
      .catch((e) => console.error("initData failed:", e))
      .finally(finish);
    return () => {
      cancelled = true;
      clearTimeout(safety);
      unsub();
    };
  }, []);

  const value = {
    user,
    ready,
    tick,
    refresh,
    login: (c) => doLogin(c),
    signup: (c) => doSignup(c),
    logout: () => doLogout(),
  };

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
