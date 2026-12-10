import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentWedding, WeddingError } from "@/modules/weddings/wedding-service";

export async function loadWedding() {
  try {
    return { workspace: await getCurrentWedding(await headers()) };
  } catch (error) {
    if (error instanceof WeddingError && error.status === 401) redirect("/login");
    return { message: error instanceof WeddingError ? error.message : "The wedding workspace is temporarily unavailable." };
  }
}
