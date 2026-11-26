import "server-only";
import { revalidatePath } from "next/cache";

export function revalidateOpportunities() {
  revalidatePath("/home");
  revalidatePath("/explore");
  revalidatePath("/saved");
  revalidatePath("/compare");
  revalidatePath("/notifications");
  revalidatePath("/opportunities/[id]", "page");
}
