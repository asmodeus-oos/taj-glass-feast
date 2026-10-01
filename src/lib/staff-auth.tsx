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

  // Load staff session on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.id && parsed?.role) {
          const permissions = computePermissions(parsed.role);
          setStaffUser({ ...parsed, permissions });
          // Verify with server in background
          getSessionFn({ data: { userId: parsed.id } }).then((res) => {
            if (!res) {
              // Server rejected session
              localStorage.removeItem(STORAGE_KEY);
              setStaffUser(null);
            }
          });
        }
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    } finally {
      setLoading(false);
    }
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
      // 1. Sync client-side Supabase auth session
      try {
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: pass,
        });
      } catch (authErr) {
        console.warn("[Client Auth Sync Notice]", authErr);
      }

      // 2. Validate staff permissions with backend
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
