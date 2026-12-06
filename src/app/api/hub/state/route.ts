import { NextResponse } from "next/server";
import { getHubState } from "@/lib/hub-store";

export async function GET() {
  const state = await getHubState();
  return NextResponse.json(state);
}
