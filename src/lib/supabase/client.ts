export const isConfigured = true;

type RpcResult = { data: unknown; error: { message: string } | null };

async function api(path: string, options?: RequestInit): Promise<RpcResult> {
  const response = await fetch(path, { credentials: "include", ...options });
  const body = await response.json().catch(() => ({ error: "Request failed" }));
  if (response.ok && (path === "/api/auth/signup" || path === "/api/auth/signin" || path === "/api/auth/signout")) {
    window.dispatchEvent(new Event("examforge-auth-change"));
  }
  return response.ok
    ? { data: Object.prototype.hasOwnProperty.call(body, "data") ? body.data : body, error: null }
    : { data: null, error: { message: String(body.error || "Request failed") } };
}

export function createClient() {
  return {
    rpc: (name: string, params: Record<string, unknown> = {}) =>
      api(`/api/rpc/${encodeURIComponent(name)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params)
      }),
    auth: {
      getUser: () => api("/api/auth/me").then(result => ({ data: { user: result.data as any }, error: result.error })),
      signUp: ({ email, password, options }: any) => api("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, full_name: options?.data?.full_name || "" })
      }).then(result => ({ data: { session: result.data ? {} : null }, error: result.error })),
      signInWithPassword: ({ email, password }: any) => api("/api/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      }).then(result => ({ data: { session: result.data ? {} : null }, error: result.error })),
      signInWithOAuth: async (_options?: unknown) => ({ error: { message: "Google OAuth is not configured for the local MySQL backend." } }),
      exchangeCodeForSession: async () => ({ error: null }),
      signOut: () => api("/api/auth/signout", { method: "POST" }).then(result => ({ error: result.error })),
      updateUser: ({ data }: any) => api("/api/auth/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: data?.full_name })
      }).then(result => ({ error: result.error })),
      onAuthStateChange: (_callback: (event: string, session: unknown) => void) => ({
        data: { subscription: { unsubscribe: () => undefined } }
      })
    },
    from: (_table: string) => ({
      select: (_columns: string) => ({
        eq: (_column: string, value: string) => ({ single: () => api(`/api/profile/${encodeURIComponent(value)}`) })
      }),
      update: (values: Record<string, unknown>) => ({
        eq: (_column: string, value: string) => api(`/api/profile/${encodeURIComponent(value)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(values)
        })
      })
    })
  };
}
