import { handle } from "../_lib/api";
import { createCode, randomId } from "../_lib/crypto";
import { boardName } from "../_lib/input";

export async function POST(request: Request) {
  return handle(async (db) => {
    const name = await boardName(request);
    const id = randomId();
    const { editCode, stored } = await createCode();
    await db.prepare(
      "INSERT INTO boards (id, name, edit_code_hash, created_at) VALUES (?, ?, ?, ?)"
    ).bind(id, name, stored, new Date().toISOString()).run();

    const shareUrl = new URL(`/b/${id}`, request.url).href;
    return Response.json({ id, name, editCode, shareUrl }, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  });
}
