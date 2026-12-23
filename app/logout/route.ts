import { redirect } from "next/navigation";
import { endSession } from "@/lib/auth";
import { endAdminSession } from "@/lib/admin";

export async function GET() {
  await endSession();
  await endAdminSession();
  redirect("/");
}
