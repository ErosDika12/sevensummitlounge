import { revalidatePath } from "next/cache";
import { draftMode } from "next/headers";
import { adminRoute, json } from "@/lib/api";

/** Saved edits go live for everyone only when the owner presses Publish. */
export const POST = adminRoute(async () => {
  revalidatePath("/", "layout");
  (await draftMode()).disable();
  return json({ ok: true, at: new Date().toISOString() });
});
