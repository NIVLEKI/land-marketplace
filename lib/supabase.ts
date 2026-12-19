import { createClient } from "@supabase/supabase-js";

export const PHOTO_BUCKET = "property-images";

// Server-only client. It uses the secret key, so it must never be imported into a client component.
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
);