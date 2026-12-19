import { createContext, useContext, useEffect, useState } from "react";
import {
  fetchCurrentUser,
  getStoredToken,
  loginUser,
  logoutUser,
  registerUser,
  setStoredToken,
} from "./api";
import { DEMO_STUDENT, DEMO_TEACHER } from "./demoData";

const AuthContext = createContext(null);
const DEMO_ROLE_KEY = "quizarena_demo_role";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isDemo, setIsDemo] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getStoredToken();
    if (token) {
      fetchCurrentUser()
        .then((currentUser) => {
          setUser(currentUser);
          setIsDemo(false);
        })
        .catch(() => {
          setStoredToken(null);
          setUser(null);
        })
        .finally(() => {
          setLoading(false);
        });
      return;
    }

    const demoRole = sessionStorage.getItem(DEMO_ROLE_KEY);
    if (demoRole === "TEACHER") {
      setUser(DEMO_TEACHER);
      setIsDemo(true);
    } else if (demoRole === "STUDENT") {
      setUser(DEMO_STUDENT);
      setIsDemo(true);
    }
    setLoading(false);
  }, []);

  async function register(formData) {
    sessionStorage.removeItem(DEMO_ROLE_KEY);
    const data = await registerUser(formData);
    setStoredToken(data.access_token);
    setIsDemo(false);
    setUser(data.user);
    return data.user;
  }

  async function login(formData) {
    sessionStorage.removeItem(DEMO_ROLE_KEY);
    const data = await loginUser(formData);
    setStoredToken(data.access_token);
    setIsDemo(false);
    setUser(data.user);
    return data.user;
  }

  function enterDemoMode(role) {
    setStoredToken(null);
    sessionStorage.setItem(DEMO_ROLE_KEY, role);
    setIsDemo(true);
    setUser(role === "TEACHER" ? DEMO_TEACHER : DEMO_STUDENT);
  }

  async function logout() {
    sessionStorage.removeItem(DEMO_ROLE_KEY);
    if (!isDemo) {
      try {
        await logoutUser();
      } catch {
        // Déconnexion locale garantie
      }
    }
    setStoredToken(null);
    setIsDemo(false);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{ user, isDemo, loading, register, login, logout, enterDemoMode }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth doit être utilisé dans AuthProvider.");
  }
  return context;
}
