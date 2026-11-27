import { after } from "next/server";
import AppShell from "@/components/AppShell";
import { redirectAdminAway } from "@/lib/admin-handoff";
import { getProfile } from "@/lib/data";
import { getSession } from "@/lib/session";
import { userClient } from "@/lib/supabase";

export default async function DashboardLayout({ children }) {
  const session = await getSession();
  if (session?.accessToken) {
    await redirectAdminAway(await getProfile(session.accessToken, session.user.id));
    after(async () => {
      const { error } = await userClient(session.accessToken).rpc("record_dashboard_activity");
      if (error && error.code !== "PGRST202") console.warn("[Activity]", error.code);
    });
  }

  return <AppShell>{children}</AppShell>;
}
