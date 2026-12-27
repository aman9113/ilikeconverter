import "server-only";
import { redirect } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export async function requireCmsAdmin() {
  if (!isSupabaseConfigured()) {
    redirect("/admin/login?setup=required");
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (!user && userError?.name === "AuthSessionMissingError") {
    redirect("/admin/login");
  }
  if (userError) {
    throw new Error(`Failed to verify CMS login: ${userError.message}`);
  }
  if (!user) redirect("/admin/login");

  const { data: admin, error: adminError } = await supabase
    .from("cms_admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError) {
    throw new Error(`Failed to verify CMS admin access: ${adminError.message}`);
  }
  if (!admin) redirect("/admin/login?error=not-admin");

  return { supabase, user };
}
