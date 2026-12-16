// 浏览器里调用接口的小工具。接口约定见 docs/api.md。
import type { Ddl } from "./ddl-time";

/** 接口返回的错误：status 是 HTTP 状态码，message 是给人看的中文说明 */
export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

async function call(method: string, path: string, editCode: string, body?: unknown): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers: {
        "X-Edit-Code": editCode,
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "网络出错了，请检查网络后再试。");
  }
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
    throw new ApiError(res.status, data.error?.message ?? `操作失败（HTTP ${res.status}）`);
  }
  return res;
}

const board = (id: string) => `/api/boards/${encodeURIComponent(id)}`;

export type DdlInput = Omit<Ddl, "id">;

export async function verifyEditCode(boardId: string, editCode: string) {
  await call("POST", `${board(boardId)}/verify`, editCode);
}

export async function addDdl(boardId: string, editCode: string, input: DdlInput) {
  await call("POST", `${board(boardId)}/ddls`, editCode, input);
}

export async function updateDdl(boardId: string, editCode: string, ddlId: string, input: Partial<DdlInput>) {
  await call("PATCH", `${board(boardId)}/ddls/${encodeURIComponent(ddlId)}`, editCode, input);
}

export async function deleteDdl(boardId: string, editCode: string, ddlId: string) {
  await call("DELETE", `${board(boardId)}/ddls/${encodeURIComponent(ddlId)}`, editCode);
}

export async function deleteBoard(boardId: string, editCode: string) {
  await call("DELETE", board(boardId), editCode);
}
