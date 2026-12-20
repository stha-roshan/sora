import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as authApi from "../api/auth.api";
import * as userApi from "../api/user.api";
import * as freelancerApi from "../api/freelancer.api";
import { TOKEN_STORAGE_KEY, setUnauthorizedHandler } from "../api/axios";
import { AuthContext } from "./authContextValue";

function extractSetupFromProfile(profile) {
  if (!profile) return null;
  return {
    setupComplete: Boolean(profile.setupComplete),
    missing: Array.isArray(profile.missing) ? profile.missing : [],
  };
}

export function AuthProvider({ children }) {
  const navigate = useNavigate();

  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState(null);
  const [setup, setSetup] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));

  const clearAuthState = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
    setSetup(null);
  }, []);

  const logout = useCallback(() => {
    clearAuthState();
    navigate("/login", { replace: true });
  }, [clearAuthState, navigate]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearAuthState();
      navigate("/login", { replace: true });
    });
    return () => setUnauthorizedHandler(null);
  }, [clearAuthState, navigate]);

  const fetchSetupIfFreelancer = useCallback(async (currentUser, serverSetup) => {
    if (serverSetup && typeof serverSetup.setupComplete === "boolean") {
      return {
        setupComplete: serverSetup.setupComplete,
        missing: Array.isArray(serverSetup.missing) ? serverSetup.missing : [],
      };
    }

    if (currentUser?.role !== "FREELANCER") {
      return null;
    }

    const profile = await freelancerApi.getMyProfile();
    return extractSetupFromProfile(profile);
  }, []);

  const refreshMe = useCallback(async () => {
    const meData = await userApi.getMe();
    const resolvedUser = meData?.user || meData;
    const nextSetup = await fetchSetupIfFreelancer(resolvedUser, meData?.setup);

    setUser(resolvedUser);
    setSetup(nextSetup);
    return { user: resolvedUser, setup: nextSetup };
  }, [fetchSetupIfFreelancer]);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!storedToken) {
        if (active) setLoading(false);
        return;
      }

      try {
        const meData = await userApi.getMe();
        const resolvedUser = meData?.user || meData;
        const nextSetup = await fetchSetupIfFreelancer(resolvedUser, meData?.setup);

        if (active) {
          setToken(storedToken);
          setUser(resolvedUser);
          setSetup(nextSetup);
        }
      } catch {
        // 401 is handled by the axios interceptor; clear stale state on failure
        if (active) {
          clearAuthState();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    restoreSession();

    return () => {
      active = false;
    };
  }, [clearAuthState, fetchSetupIfFreelancer]);

  const login = useCallback(
    async (credentials) => {
      const data = await authApi.loginUser(credentials);
      const nextToken = data.token;
      const loggedInUser = data.user;

      localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
      setToken(nextToken);

      try {
        const nextSetup = await fetchSetupIfFreelancer(loggedInUser, data.setup);
        setUser(loggedInUser);
        setSetup(nextSetup);
        return { user: loggedInUser, setup: nextSetup };
      } catch (err) {
        // Keep login working even if profile fetch hits an unexpected issue unless unauthorized
        if (err.response?.status === 401) {
          clearAuthState();
          throw err;
        }
        setUser(loggedInUser);
        setSetup(null);
        return { user: loggedInUser, setup: null };
      }
    },
    [clearAuthState, fetchSetupIfFreelancer]
  );

  const register = useCallback(
    async (payload) => {
      await authApi.registerUser(payload);
      return login({ email: payload.email, password: payload.password });
    },
    [login]
  );

  const syncSetupFromProfile = useCallback((profile) => {
    setSetup(extractSetupFromProfile(profile));
  }, []);

  const value = {
    user,
    setup,
    token,
    loading,
    login,
    register,
    logout,
    refreshMe,
    syncSetupFromProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
