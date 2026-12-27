import { dayStops } from "@/lib/server/schedule";
import { errorResponse, requireStaff } from "@/lib/server/staff";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DAYS = 7;

/**
 * POST { date: "YYYY-MM-DD" } → { date, stops } for one day, or
 * POST { dates: [...] } (up to 7) → { days: [{ date, stops }] }. Team members only.
 */
export async function POST(req: Request) {
  try {
    await requireStaff(req);
    const body = (await req.json().catch(() => ({}))) as { date?: string; dates?: string[] };
    if (Array.isArray(body.dates)) {
      const dates = body.dates.filter((d) => DATE.test(d)).slice(0, MAX_DAYS);
      if (!dates.length) return Response.json({ error: "Pick at least one date." }, { status: 400 });
      const days = [];
      for (const date of dates) days.push({ date, stops: await dayStops(date) });
      return Response.json({ days }, { headers: { "Cache-Control": "no-store" } });
    }
    if (!body.date || !DATE.test(body.date)) return Response.json({ error: "Pick a date." }, { status: 400 });
    const stops = await dayStops(body.date);
    return Response.json({ date: body.date, stops }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return errorResponse(err);
  }
}
