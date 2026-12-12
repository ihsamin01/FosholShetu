"use client";
// ─────────────────────────────────────────────────────────────
//  Supabase client. Reads credentials from env; when they are
//  absent the app silently falls back to localStorage (so the
//  demo keeps working before the backend is configured).
//  Set these in .env.local (and in Vercel » Project » Settings):
//    NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
//    NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...   (anon / public key)
// ─────────────────────────────────────────────────────────────
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const hasSupabase = Boolean(url && anon);

export const supabase = hasSupabase
  ? createClient(url, anon, {
      auth: { persistSession: false },
      realtime: { params: { eventsPerSecond: 5 } },
    })
  : null;
