import { getCloudflareContext } from "@opennextjs/cloudflare";
import { matches } from "./crypto";

class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

export function invalid(message: string): never {
  throw new ApiError(400, "INVALID_INPUT", message);
}

export function missingDdl(): never {
  throw new ApiError(404, "DDL_NOT_FOUND", "找不到该条目。");
}

export async function handle(run: (db: D1Database) => Promise<Response>) {
  try {
    return await run(getCloudflareContext().env.DB);
  } catch (error) {
    const { status, code, message } = error instanceof ApiError
      ? error
      : new ApiError(500, "INTERNAL_ERROR", "服务暂时不可用。");
    return Response.json({ error: { code, message } }, { status });
  }
}

export function checkId(id: string) {
  if (!/^[A-Za-z0-9_-]+$/.test(id)) invalid("编号格式错误。");
}

export async function board(db: D1Database, id: string, editRequest?: Request) {
  checkId(id);
  const row = await db.prepare(
    "SELECT name, edit_code_hash FROM boards WHERE id = ?"
  ).bind(id).first<{ name: string; edit_code_hash: string }>();
  if (!row) throw new ApiError(404, "BOARD_NOT_FOUND", "找不到看板。");
  if (editRequest) {
    const code = editRequest.headers.get("X-Edit-Code");
    if (!code || !(await matches(row.edit_code_hash, code))) {
      throw new ApiError(401, "INVALID_EDIT_CODE", "编辑码无效。");
    }
  }
  return { id, name: row.name };
}
