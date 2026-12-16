import { board, checkId, handle, missingDdl } from "@/app/api/_lib/api";
import { ddlInput } from "@/app/api/_lib/input";

type Context = RouteContext<"/api/boards/[id]/ddls/[ddlId]">;

export async function PATCH(request: Request, ctx: Context) {
  return handle(async (db) => {
    const { id, ddlId } = await ctx.params;
    checkId(ddlId);
    await board(db, id, request);
    const { course, content, dueAt } = await ddlInput(request);
    // 仅未提交的字段绑定为 null，避免并发修改不同字段时相互覆盖。
    const row = await db.prepare(
      `UPDATE ddls SET course = COALESCE(?, course), content = COALESCE(?, content),
       due_at = COALESCE(?, due_at), updated_at = ?
       WHERE board_id = ? AND id = ?
       RETURNING id, course, content, due_at AS dueAt`
    ).bind(course, content, dueAt, new Date().toISOString(), id, ddlId).first();
    if (!row) missingDdl();
    return Response.json(row);
  });
}

export async function DELETE(request: Request, ctx: Context) {
  return handle(async (db) => {
    const { id, ddlId } = await ctx.params;
    checkId(ddlId);
    await board(db, id, request);
    const result = await db.prepare(
      "DELETE FROM ddls WHERE board_id = ? AND id = ?"
    ).bind(id, ddlId).run();
    if (!result.meta.changes) missingDdl();
    return new Response(null, { status: 204 });
  });
}
