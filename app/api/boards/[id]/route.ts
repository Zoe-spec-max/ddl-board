import { board, handle } from "@/app/api/_lib/api";

export async function GET(_request: Request, ctx: RouteContext<"/api/boards/[id]">) {
  return handle(async (db) => {
    const { id } = await ctx.params;
    const info = await board(db, id);
    const { results } = await db.prepare(
      `SELECT id, course, content, due_at AS dueAt FROM ddls
       WHERE board_id = ? ORDER BY due_at, id`
    ).bind(id).all();
    return Response.json({ ...info, ddls: results });
  });
}
