import { board, handle } from "@/app/api/_lib/api";
import { calendar, type CalendarEntry } from "@/app/api/_lib/calendar";

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/boards/[id]/calendar.ics">,
) {
  return handle(async (db) => {
    const { id } = await ctx.params;
    const info = await board(db, id);
    const { results } = await db.prepare(
      `SELECT id, course, content, due_at, updated_at FROM ddls
       WHERE board_id = ? ORDER BY due_at, id`
    ).bind(id).all<CalendarEntry>();
    return new Response(calendar(info, results), {
      headers: { "Content-Type": "text/calendar; charset=utf-8" },
    });
  });
}
