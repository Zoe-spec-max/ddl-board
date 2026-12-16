import { board, handle } from "@/app/api/_lib/api";

export async function POST(request: Request, ctx: RouteContext<"/api/boards/[id]/verify">) {
  return handle(async (db) => {
    const { id } = await ctx.params;
    await board(db, id, request);
    return new Response(null, { status: 204 });
  });
}
