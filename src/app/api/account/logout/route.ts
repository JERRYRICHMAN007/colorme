import { NextResponse } from "next/server";
import { signOut } from "@/lib/customers";

export async function POST(req: Request) {
  await signOut();
  return NextResponse.redirect(new URL("/", req.url), 303);
}
