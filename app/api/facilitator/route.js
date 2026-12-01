import { NextResponse } from "next/server";
import { canUseFacilitator } from "../../../lib/access";
import { createFacilitatorReport, listFacilitatorReports } from "../../../lib/facilitator-store";
import { readSessionUser } from "../../../lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function requireFacilitator() {
  const user = await readSessionUser();
  if (!user) return { error: NextResponse.json({ error: "መጀመሪያ ይግቡ።" }, { status: 401 }) };
  if (!canUseFacilitator(user)) {
    return { error: NextResponse.json({ error: "ይህ ቅጽ ለተፈቀዱ ፋሲሊቴተሮች ብቻ ነው።" }, { status: 403 }) };
  }
  return { user };
}

export async function GET() {
  const auth = await requireFacilitator();
  if (auth.error) return auth.error;
  try {
    const reports = await listFacilitatorReports(auth.user);
    return NextResponse.json({ reports });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "ቅጾቹ አልተነበቡም።" }, { status: 500 });
  }
}

export async function POST(request) {
  const auth = await requireFacilitator();
  if (auth.error) return auth.error;
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "መረጃው አልተነበበም።" }, { status: 400 });
  }
  try {
    const created = await createFacilitatorReport(auth.user, body);
    if (created.error) return NextResponse.json({ error: created.error }, { status: created.status || 400 });
    return NextResponse.json({ report: created.report });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "ቅጹ አልተቀመጠም።" }, { status: 500 });
  }
}
