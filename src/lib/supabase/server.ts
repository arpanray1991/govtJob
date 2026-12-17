export async function createClient() {
  return { auth: { exchangeCodeForSession: async () => ({ error: null }) } };
}
