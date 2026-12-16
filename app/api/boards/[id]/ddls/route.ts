import { board, handle } from "@/app/api/_lib/api";
import { randomId } from "@/app/api/_lib/crypto";
import { ddlInput } from "@/app/api/_lib/input";

export async function POST(request: Request, ctx: RouteContext<"/api/boards/[id]/ddls">) {
  return handle(async (db) => {
    const { id } = await ctx.params;
    await board(db, id, request);
    const input = await ddlInput(request);
    const ddlId = randomId(16);
    const now = new Date().toISOString();
    await db.prepare(
      `INSERT INTO ddls (id, board_id, course, content, due_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).bind(ddlId, id, input.course, input.content, input.dueAt, now, now).run();
    return Response.json({ id: ddlId, ...input }, { status: 201 });
  });
}
