// Détermine si la plateforme tourne sur une vraie base (Supabase) ou en données de démonstration.
export const hasDatabase = () => !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
export const hasStripe = () => !!process.env.STRIPE_SECRET_KEY;
export const appEnv = () => (process.env.APP_ENV === "production" ? "production" : "test");
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
