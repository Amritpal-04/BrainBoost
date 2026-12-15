import { useCallback, useEffect, useRef, useState } from "react";
import { AuthContext } from "./authState";
import { request } from "../services/quizApi";


export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, loading: Boolean(sessionStorage.getItem("token")), error: "" });

  const generation = useRef(0);
  const refresh = useCallback(async () => {
    const current = ++generation.current;
    if (!sessionStorage.getItem("token")) {
      setState({ user: null, loading: false, error: "" });
      return null;
    }
    setState(current => ({ ...current, loading: true, error: "" }));
    try {
      const user = await request("/auth/me");
      if (current !== generation.current) return null;
      sessionStorage.setItem("user", JSON.stringify(user));
      setState({ user, loading: false, error: "" });
      return user;
    } catch (error) {
      if (current !== generation.current) return null;
      if (error.status === 401) {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");
        setState({ user: null, loading: false, error: "" });
      } else {
        setState({ user: null, loading: false, error: error.message });
      }
      throw error;
    }
  }, []);

  useEffect(() => {
    if (!sessionStorage.getItem("token")) return;
    const controller = new AbortController();
    request("/auth/me", { signal: controller.signal }).then(user => {
      if (controller.signal.aborted || generation.current !== 0) return;
      sessionStorage.setItem("user", JSON.stringify(user));
      setState({ user, loading: false, error: "" });
    }).catch(error => {
      if (controller.signal.aborted || generation.current !== 0) return;
      if (error.status === 401) {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");
      }
      setState({ user: null, loading: false, error: error.status === 401 ? "" : error.message });
    });
    return () => controller.abort();
  }, []);
  return <AuthContext.Provider value={{ ...state, refresh }}>{children}</AuthContext.Provider>;
}

