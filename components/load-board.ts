// 读取看板（只在服务端用）。
// 直接调用 Codex 写的 GET /api/boards/{id} 处理函数，拿到的数据格式和 docs/api.md 完全一致，
// 又省掉一次网络请求（同一个 Worker 里调用，不走 HTTP）。
import { notFound } from "next/navigation";
import { GET } from "@/app/api/boards/[id]/route";
import type { Ddl } from "./ddl-time";

export type Board = { id: string; name: string; ddls: Ddl[] };

export async function loadBoard(id: string): Promise<{ board: Board; nowMs: number }> {
  const res = await GET(new Request(`https://internal/api/boards/${encodeURIComponent(id)}`), {
    params: Promise.resolve({ id }),
  });
  // 编号格式不对（400）或看板不存在（404），都显示"找不到看板"页
  if (res.status === 400 || res.status === 404) notFound();
  if (!res.ok) throw new Error(`读取看板失败：HTTP ${res.status}`);
  const board = (await res.json()) as Board;
  // 读完数据时记下"现在"，页面用这个时刻算"还剩几天"，保证服务端和浏览器显示一致
  return { board, nowMs: Date.now() };
}
