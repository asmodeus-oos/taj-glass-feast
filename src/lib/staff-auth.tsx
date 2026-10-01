import { createContext, useContext, useEffect, useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";

import {
  type StaffPermissions,
  type StaffRole,
  computePermissions,
  getStaffSession,
  staffLogin,
} from "./staff-auth.functions";

export interface StaffUser {
  id: string;
  email: string;
  role: StaffRole;
  permissions: StaffPermissions;
}

interface StaffAuthContextType {
  staffUser: StaffUser | null;
  loading: boolean;
  login: (email: string, pass: string) => Promise<boolean>;
  logout: () => void;
}

const StaffAuthContext = createContext<StaffAuthContextType | null>(null);

const STORAGE_KEY = "taj_staff_session";
const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

export function StaffAuthProvider({ children }: { children: React.ReactNode }) {
  const [staffUser, setStaffUser] = useState<StaffUser | null>(null);
  const [loading, setLoading] = useState(true);

  const loginFn = useServerFn(staffLogin);
  const getSessionFn = useServerFn(getStaffSession);

  // Load and sync staff session on mount
  useEffect(() => {
    let isMounted = true;

    const initStaffAuth = async () => {
      try {
        // 1. Check local cached staff session
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.id && parsed?.role) {
            const permissions = computePermissions(parsed.role);
            if (isMounted) setStaffUser({ ...parsed, permissions });
          }
        }

        // 2. Check active Supabase Auth user to verify/hydrate session
        const { data: authData } = await supabase.auth.getUser();
        if (authData?.user?.id) {
          const res = await getSessionFn({ data: { email: authData.user.email ?? "" } });
          if (res?.role && isMounted) {
            const userObj: StaffUser = {
              id: authData.user.id,
              email: authData.user.email || "",
              role: res.role,
              permissions: res.permissions,
            };
            setStaffUser(userObj);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(userObj));
          } else if (!res && !raw && isMounted) {
            setStaffUser(null);
          }
        }
      } catch (err) {
        console.warn("[Staff Auth Init Notice]", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    initStaffAuth();

    // 3. Listen to auth state changes
    const { data: authSub } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!session?.user?.id) {
        if (isMounted) {
          localStorage.removeItem(STORAGE_KEY);
          setStaffUser(null);
        }
        return;
      }

      try {
        const res = await getSessionFn({ data: { email: session.user.email ?? "" } });
        if (res?.role && isMounted) {
          const userObj: StaffUser = {
            id: session.user.id,
            email: session.user.email || "",
            role: res.role,
            permissions: res.permissions,
          };
          setStaffUser(userObj);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(userObj));
        }
      } catch {
        // Non-critical session check failure
      }
    });

    return () => {
      isMounted = false;
      authSub.subscription.unsubscribe();
    };
  }, []);

  // Inactivity auto-logout tracking
  useEffect(() => {
    if (!staffUser) return;

    let timer: NodeJS.Timeout;

    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        toast.info("Session expired due to inactivity.");
        logout();
      }, INACTIVITY_TIMEOUT_MS);
    };

    const events = ["mousedown", "keydown", "scroll", "touchstart"];
    events.forEach((ev) => window.addEventListener(ev, resetTimer));
    resetTimer();

    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [staffUser]);

  const login = async (email: string, pass: string): Promise<boolean> => {
    try {
      // 1. Verify credentials client-side with the publishable key. If this fails
      //    we must NOT fall back to the server function, otherwise a stale session
      //    could be reused to obtain a staff role.
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: pass,
      });
      if (authErr) {
        console.warn("[Client Auth Sync Notice]", authErr);
        return false;
      }

      // 2. Resolve staff permissions from the verified session (bearer token).
      const res = await loginFn({ data: { email: email.trim(), password: pass } });
      if (res.success && res.user) {
        const userObj: StaffUser = {
          id: res.user.id,
          email: res.user.email || email,
          role: res.user.role,
          permissions: res.user.permissions,
        };
        setStaffUser(userObj);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(userObj));
        return true;
      }
      return false;
    } catch (err: any) {
      toast.error(err.message || "Invalid credentials or unauthorized access.");
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setStaffUser(null);
    supabase.auth.signOut().catch(() => {});
  };

  return (
    <StaffAuthContext.Provider value={{ staffUser, loading, login, logout }}>
      {children}
    </StaffAuthContext.Provider>
  );
}

export function useStaffAuth() {
  const ctx = useContext(StaffAuthContext);
  if (!ctx) throw new Error("useStaffAuth must be used inside StaffAuthProvider");
  return ctx;
}
