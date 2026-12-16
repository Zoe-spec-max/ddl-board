import { board, handle, missingBoard } from "@/app/api/_lib/api";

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

export async function DELETE(request: Request, ctx: RouteContext<"/api/boards/[id]">) {
  return handle(async (db) => {
    const { id } = await ctx.params;
    await board(db, id, request);
    const [, deleted] = await db.batch([
      db.prepare("DELETE FROM ddls WHERE board_id = ?").bind(id),
      db.prepare("DELETE FROM boards WHERE id = ?").bind(id),
    ]);
    // 另一个请求可能在验码后抢先删除了看板。
    if (!deleted.meta.changes) missingBoard();
    return new Response(null, { status: 204 });
  });
}
