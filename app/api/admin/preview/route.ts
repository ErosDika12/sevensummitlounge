import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";

/** Preview: the signed-in owner sees saved but unpublished edits. Everyone else keeps the published site. */
export async function GET(req: Request) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const to = new URL(req.url).searchParams.get("to") ?? "/";
  const safe = /^\/(en)?(\/(menu|story|privacy|terms))?$|^\/(en\/)?$/.test(to) ? to : "/";
  const dm = await draftMode();
  if (new URL(req.url).searchParams.get("off") === "1") {
    dm.disable();
    redirect("/admin");
  }
  dm.enable();
  redirect(safe);
}
