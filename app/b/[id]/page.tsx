import DdlList from "@/components/DdlList";
import { loadBoard } from "@/components/load-board";

// 看板页：/b/{看板编号}
// 数据来自 GET /api/boards/{id}（见 components/load-board.ts）。
export default async function BoardPage({ params }: PageProps<"/b/[id]">) {
  const { id } = await params;
  const { board, nowMs } = await loadBoard(id);

  return (
    <main className="mx-auto w-full max-w-xl px-4 py-6">
      <header className="mb-5">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">DDL 看板</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">{board.name}</h1>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">时间均为北京时间</p>
      </header>
      <DdlList boardId={board.id} ddls={board.ddls} nowMs={nowMs} />
    </main>
  );
}
