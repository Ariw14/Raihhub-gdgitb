import "server-only";
import { revalidatePath } from "next/cache";

export function revalidateOpportunities() {
  revalidatePath("/home");
  revalidatePath("/explore");
  revalidatePath("/saved");
  revalidatePath("/opportunities/[id]", "page");
}
