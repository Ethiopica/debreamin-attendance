import { NextResponse } from "next/server";
import { canUseFacilitator } from "../../../../lib/access";
import { deleteFacilitatorReport, getFacilitatorReport, updateFacilitatorReport } from "../../../../lib/facilitator-store";
import { readSessionUser } from "../../../../lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function validId(id) {
  return /^[a-f0-9]{32}$/.test(id);
}

async function requireFacilitator() {
  const user = await readSessionUser();
  if (!user) return { error: NextResponse.json({ error: "መጀመሪያ ይግቡ።" }, { status: 401 }) };
  if (!canUseFacilitator(user)) {
    return { error: NextResponse.json({ error: "ይህ ቅጽ ለተፈቀዱ ፋሲሊቴተሮች ብቻ ነው።" }, { status: 403 }) };
  }
  return { user };
}

export async function GET(_request, { params }) {
  const auth = await requireFacilitator();
  if (auth.error) return auth.error;
  const { id } = await params;
  if (!validId(id)) return NextResponse.json({ error: "ቅጹ አልተገኘም።" }, { status: 404 });
  try {
    const result = await getFacilitatorReport(auth.user, id);
    if (result.error) return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    return NextResponse.json({ report: result.report });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "ቅጹ አልተነበበም።" }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  const auth = await requireFacilitator();
  if (auth.error) return auth.error;
  const { id } = await params;
  if (!validId(id)) return NextResponse.json({ error: "ቅጹ አልተገኘም።" }, { status: 404 });
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "መረጃው አልተነበበም።" }, { status: 400 });
  }
  try {
    const result = await updateFacilitatorReport(auth.user, id, body);
    if (result.error) return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    return NextResponse.json({ report: result.report });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "ቅጹ አልተቀመጠም።" }, { status: 500 });
  }
}

export async function DELETE(_request, { params }) {
  const auth = await requireFacilitator();
  if (auth.error) return auth.error;
  const { id } = await params;
  if (!validId(id)) return NextResponse.json({ error: "ቅጹ አልተገኘም።" }, { status: 404 });
  try {
    const result = await deleteFacilitatorReport(auth.user, id);
    if (result.error) return NextResponse.json({ error: result.error }, { status: result.status || 400 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "ቅጹ አልተወገደም።" }, { status: 500 });
  }
}
