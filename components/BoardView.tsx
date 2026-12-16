"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, addDdl, deleteBoard, deleteDdl, updateDdl, verifyEditCode } from "./api-client";
import DdlForm from "./DdlForm";
import DdlList from "./DdlList";
import type { Ddl } from "./ddl-time";
import { forgetEditCode, loadEditCode, saveEditCode } from "./edit-code-store";

type Board = { id: string; name: string; ddls: Ddl[] };

const btn = "rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700";
const linkBtn = "text-sm text-zinc-600 underline dark:text-zinc-400";

/** 看板页的主体：平时只读；输入正确的编辑码后可以增删改 */
export default function BoardView({ board, nowMs }: { board: Board; nowMs: number }) {
  const router = useRouter();
  const [editCode, setEditCode] = useState<string | null>(null); // 有值 = 编辑模式
  const [gateOpen, setGateOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  /** 编辑码失效（401）时退出编辑并清掉记住的码；其他错误原样抛出给表单显示 */
  function handleError(err: unknown): never {
    if (err instanceof ApiError && err.status === 401) {
      forgetEditCode(board.id);
      setEditCode(null);
      setNotice("编辑码无效或已失效，请重新输入。");
    }
    throw err;
  }

  async function startEditing() {
    setNotice("");
    const saved = loadEditCode(board.id);
    if (saved) {
      try {
        await verifyEditCode(board.id, saved);
        setEditCode(saved);
        return;
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) forgetEditCode(board.id);
        else {
          setNotice(err instanceof Error ? err.message : "验证失败");
          return;
        }
      }
    }
    setGateOpen(true);
  }

  function stopEditing() {
    setEditCode(null);
    setAdding(false);
    setEditingId(null);
  }

  async function remove(ddl: Ddl) {
    if (!editCode) return;
    if (!confirm(`删除“${ddl.course}：${ddl.content}”？删除后无法恢复。`)) return;
    try {
      await deleteDdl(board.id, editCode, ddl.id);
      router.refresh();
    } catch (err) {
      try {
        handleError(err);
      } catch (e) {
        setNotice(e instanceof Error ? e.message : "删除失败");
      }
    }
  }

  return (
    <>
      <header className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">DDL 看板</p>
          <h1 className="mt-1 break-words text-2xl font-semibold tracking-tight">{board.name}</h1>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">时间均为北京时间</p>
        </div>
        {editCode ? (
          <button type="button" onClick={stopEditing} className={`${btn} shrink-0`}>
            完成编辑
          </button>
        ) : (
          <button type="button" onClick={startEditing} className={`${btn} shrink-0`}>
            编辑
          </button>
        )}
      </header>

      {notice && (
        <p role="status" className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          {notice}
        </p>
      )}

      {gateOpen && !editCode && (
        <EditCodeGate
          boardId={board.id}
          onCancel={() => setGateOpen(false)}
          onSuccess={(code) => {
            setEditCode(code);
            setGateOpen(false);
            setNotice("");
          }}
        />
      )}

      {editCode && (
        <div className="mb-6">
          {adding ? (
            <DdlForm
              submitLabel="添加"
              onCancel={() => setAdding(false)}
              onSubmit={async (input) => {
                await addDdl(board.id, editCode, input).catch(handleError);
                setAdding(false);
                router.refresh();
              }}
            />
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="w-full rounded-xl border border-dashed border-zinc-400 py-3 text-base dark:border-zinc-600"
            >
              + 添加 DDL
            </button>
          )}
        </div>
      )}

      <DdlList
        boardId={board.id}
        ddls={board.ddls}
        nowMs={nowMs}
        renderExtra={
          editCode
            ? (ddl) =>
                editingId === ddl.id ? (
                  <div className="mt-3">
                    <DdlForm
                      initial={ddl}
                      submitLabel="保存"
                      onCancel={() => setEditingId(null)}
                      onSubmit={async (input) => {
                        await updateDdl(board.id, editCode, ddl.id, input).catch(handleError);
                        setEditingId(null);
                        router.refresh();
                      }}
                    />
                  </div>
                ) : (
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => setEditingId(ddl.id)} className={btn}>
                      修改
                    </button>
                    <button type="button" onClick={() => remove(ddl)} className={`${btn} text-red-600 dark:text-red-400`}>
                      删除
                    </button>
                  </div>
                )
            : undefined
        }
      />

      {editCode && (
        <DangerZone
          board={board}
          onDelete={async () => {
            await deleteBoard(board.id, editCode).catch(handleError);
            forgetEditCode(board.id);
            router.replace("/");
          }}
          onForgetCode={() => {
            forgetEditCode(board.id);
            setNotice("已在这台设备上忘记编辑码，下次编辑需要重新输入。");
          }}
        />
      )}
    </>
  );
}

/** 输入编辑码的小表单 */
function EditCodeGate({
  boardId,
  onSuccess,
  onCancel,
}: {
  boardId: string;
  onSuccess: (code: string) => void;
  onCancel: () => void;
}) {
  const [code, setCode] = useState("");
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setError("");
    try {
      await verifyEditCode(boardId, trimmed);
      if (remember) saveEditCode(boardId, trimmed);
      onSuccess(trimmed);
    } catch (err) {
      setError(err instanceof ApiError && err.status === 401 ? "编辑码不对，请检查后再试。" : err instanceof Error ? err.message : "验证失败");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mb-6 flex flex-col gap-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
      <label className="flex flex-col gap-1 text-sm">
        编辑码
        <input
          aria-label="编辑码"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="建看板时拿到的那串字母和数字"
          className="rounded-lg border border-zinc-300 bg-transparent px-3 py-2.5 font-mono text-base outline-none focus:border-zinc-500 dark:border-zinc-700"
        />
      </label>
      <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
        <input
          type="checkbox"
          aria-label="在这台设备上记住编辑码"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
          className="h-4 w-4"
        />
        在这台设备上记住编辑码（公用电脑请取消）
      </label>
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={!code.trim() || busy}
          className="flex-1 rounded-lg bg-zinc-900 px-4 py-2.5 text-base font-medium text-white disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900"
        >
          {busy ? "正在验证…" : "进入编辑"}
        </button>
        <button type="button" onClick={onCancel} className="rounded-lg border border-zinc-300 px-4 py-2.5 text-base dark:border-zinc-700">
          取消
        </button>
      </div>
    </form>
  );
}

/** 页面最下方的危险操作：删除整个看板（要求再输一遍班级名）、忘记编辑码 */
function DangerZone({
  board,
  onDelete,
  onForgetCode,
}: {
  board: Board;
  onDelete: () => Promise<void>;
  onForgetCode: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const matches = typed.trim() === board.name;

  async function confirmDelete() {
    if (!matches || busy) return;
    setBusy(true);
    setError("");
    try {
      await onDelete();
    } catch (err) {
      setError(err instanceof Error ? err.message : "删除失败");
      setBusy(false);
    }
  }

  return (
    <section className="mt-12 border-t border-zinc-200 pt-6 dark:border-zinc-800">
      <button type="button" onClick={onForgetCode} className={linkBtn}>
        在这台设备上忘记编辑码
      </button>
      <div className="mt-6">
        {!open ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-600 dark:border-red-800 dark:text-red-400"
          >
            删除整个看板
          </button>
        ) : (
          <div className="flex flex-col gap-3 rounded-xl border border-red-300 p-4 dark:border-red-800">
            <p className="text-sm">
              将删除看板和里面的全部 {board.ddls.length} 条 DDL，<strong>无法恢复</strong>。请输入班级名
              “<span className="font-semibold">{board.name}</span>”确认。
            </p>
            <input
              aria-label="输入班级名确认删除"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              className="rounded-lg border border-zinc-300 bg-transparent px-3 py-2.5 text-base outline-none dark:border-zinc-700"
            />
            {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={confirmDelete}
                disabled={!matches || busy}
                className="flex-1 rounded-lg bg-red-600 px-4 py-2.5 text-base font-medium text-white disabled:opacity-40"
              >
                {busy ? "正在删除…" : "永久删除"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setTyped("");
                }}
                className="rounded-lg border border-zinc-300 px-4 py-2.5 text-base dark:border-zinc-700"
              >
                取消
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
