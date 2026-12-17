"use client";

import { createContext, useContext, useEffect, useState } from "react";
type User = { id: string; email?: string; user_metadata?: { full_name?: string; avatar_url?: string } };
import { createClient, isConfigured } from "@/lib/supabase/client";

const AuthContext = createContext<{
  user: User | null; loading: boolean; isAdmin: boolean; adminLoading: boolean; adminError: string;
}>({ user: null, loading: true, isAdmin: false, adminLoading: false, adminError: "" });
export const useAuth = () => useContext(AuthContext);

export function Providers({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(isConfigured);
  const [adminAccess, setAdminAccess] = useState<{ userId: string; allowed: boolean; error: string } | null>(null);
  useEffect(() => {
    if (!isConfigured) return;
    const supabase = createClient();
    let active = true;
    const refreshUser = () => supabase.auth.getUser()
      .then(({ data }: { data: { user: User | null } }) => {
        if (active) { setUser(data?.user ?? null); setLoading(false); }
      })
      .catch(() => {
        if (active) { setUser(null); setLoading(false); }
      });
    void refreshUser();
    window.addEventListener("examforge-auth-change", refreshUser);
    return () => { active = false; window.removeEventListener("examforge-auth-change", refreshUser); };
  }, []);
  useEffect(() => {
    if (!user || !isConfigured) { setAdminAccess(null); return; }
    let active = true;
    createClient().rpc("is_admin").then(({ data, error }) => {
      if (active) setAdminAccess({ userId: user.id, allowed: !error && data === true, error: error?.message ?? "" });
    });
    return () => { active = false; };
  }, [user]);
  const access = adminAccess?.userId === user?.id ? adminAccess : null;
  return <AuthContext.Provider value={{
    user, loading, isAdmin: access?.allowed ?? false,
    adminLoading: Boolean(user && !access), adminError: access?.error ?? ""
  }}>{children}</AuthContext.Provider>;
}
