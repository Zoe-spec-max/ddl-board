import BoardView from "@/components/BoardView";
import { loadBoard } from "@/components/load-board";

// 看板页：/b/{看板编号}
// 数据来自 GET /api/boards/{id}（见 components/load-board.ts）；编辑功能在 BoardView 里。
export default async function BoardPage({ params }: PageProps<"/b/[id]">) {
  const { id } = await params;
  const { board, nowMs } = await loadBoard(id);

  return (
    <main className="mx-auto w-full max-w-xl px-4 py-6">
      <BoardView board={board} nowMs={nowMs} />
    </main>
  );
}
