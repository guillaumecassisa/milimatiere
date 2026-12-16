import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/auth/server";
import { hasDatabase, SITE_URL } from "@/lib/data/mode";

export async function POST() {
  if (hasDatabase()) await (await supabaseServer()).auth.signOut();
  return NextResponse.redirect(new URL("/", SITE_URL), { status: 303 });
}
