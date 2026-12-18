"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ApiError, addDdl, deleteBoard, deleteDdl, updateDdl, verifyEditCode } from "./api-client";
import CalendarSubscribe from "./CalendarSubscribe";
import DdlForm from "./DdlForm";
import DdlList, { sortAndGroup } from "./DdlList";
import type { Ddl } from "./ddl-time";
import { forgetEditCode, loadEditCode, saveEditCode } from "./edit-code-store";
import { PencilIcon } from "./icons";
import { forgetBoard, rememberBoard } from "./recent-boards";
import ThemeToggle from "./ThemeToggle";
import { card, inputBox, pillBtn, primaryBtn, secondaryBtn } from "./ui-styles";
import { useDoneIds } from "./use-done-ids";

type Board = { id: string; name: string; ddls: Ddl[] };

const smallBtn =
  "rounded-lg border border-zinc-300 px-3.5 py-2 text-sm active:bg-zinc-100 dark:border-zinc-700 dark:active:bg-zinc-800";

/** 看板页的主体：平时只读；输入正确的编辑码后可以增删改 */
export default function BoardView({ board, nowMs }: { board: Board; nowMs: number }) {
  const router = useRouter();
  const [editCode, setEditCode] = useState<string | null>(null); // 有值 = 编辑模式
  const [gateOpen, setGateOpen] = useState(false);
  const [addAfterGate, setAddAfterGate] = useState(false); // 从"添加第一条"进来的：验完码直接打开添加表单
  const [notice, setNotice] = useState("");
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const { doneIds, toggle } = useDoneIds(board.id);

  // 打开过的看板记进"我的看板"（只存本机）
  useEffect(() => {
    rememberBoard(board.id, board.name);
  }, [board.id, board.name]);

  const { groups } = sortAndGroup(board.ddls, nowMs);
  const todayCount = groups.today.length;
  const todo = [...groups.today, ...groups.week, ...groups.later].filter((x) => !doneIds.has(x.ddl.id)).length;

  /** 编辑码失效（401）时退出编辑并清掉记住的码；其他错误原样抛出给表单显示 */
  function handleError(err: unknown): never {
    if (err instanceof ApiError && err.status === 401) {
      forgetEditCode(board.id);
      setEditCode(null);
      setNotice("编辑码无效或已失效，请重新输入。");
    }
    throw err;
  }

  function enterEditing(code: string, openAdd: boolean) {
    setEditCode(code);
    setGateOpen(false);
    setNotice("");
    if (openAdd) setAdding(true);
  }

  async function startEditing(openAdd = false) {
    setNotice("");
    const saved = loadEditCode(board.id);
    if (saved) {
      try {
        await verifyEditCode(board.id, saved);
        enterEditing(saved, openAdd);
        return;
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) forgetEditCode(board.id);
        else {
          setNotice(err instanceof Error ? err.message : "验证失败");
          return;
        }
      }
    }
    setAddAfterGate(openAdd);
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
      <header className="mb-8">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="-ml-1 rounded-lg px-1 py-2 text-sm text-zinc-500 dark:text-zinc-400">
            DDL 看板
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {editCode ? (
              <button type="button" onClick={stopEditing} className={pillBtn}>
                完成
              </button>
            ) : (
              <button type="button" onClick={() => startEditing()} className={pillBtn}>
                <PencilIcon />
                编辑
              </button>
            )}
          </div>
        </div>
        <h1 className="mt-4 break-words text-[26px] font-semibold leading-tight tracking-tight">{board.name}</h1>
        {board.ddls.length > 0 && (
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            {todayCount > 0 && (
              <>
                今天截止 <span className="font-semibold text-red-600 dark:text-red-400">{todayCount}</span> 项 ·{" "}
              </>
            )}
            {todo > 0 ? `还有 ${todo} 项没完成` : "最近的都完成了"}
          </p>
        )}
      </header>

      {notice && (
        <p role="status" className="mb-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
          {notice}
        </p>
      )}

      {gateOpen && !editCode && (
        <EditCodeGate
          boardId={board.id}
          onCancel={() => setGateOpen(false)}
          onSuccess={(code) => enterEditing(code, addAfterGate)}
        />
      )}

      {editCode && (
        <div className="mb-8">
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
              className="w-full rounded-2xl border border-violet-200 bg-violet-50 py-3.5 text-base font-medium text-violet-700 active:bg-violet-100 dark:border-violet-900 dark:bg-violet-950/50 dark:text-violet-300 dark:active:bg-violet-950"
            >
              + 添加 DDL
            </button>
          )}
        </div>
      )}

      <DdlList
        ddls={board.ddls}
        nowMs={nowMs}
        doneIds={doneIds}
        onToggle={toggle}
        onAddFirst={
          editCode
            ? adding
              ? undefined
              : () => setAdding(true)
            : () => startEditing(true)
        }
        renderExtra={
          editCode
            ? (ddl) =>
                editingId === ddl.id ? (
                  <div className="mt-4 border-t border-zinc-200/70 pt-4 dark:border-zinc-800">
                    <DdlForm
                      inCard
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
                  // 修改、删除靠右放并拉开距离，避免误点
                  <div className="mt-4 flex justify-end gap-3 border-t border-zinc-200/70 pt-3 dark:border-zinc-800">
                    <button type="button" onClick={() => setEditingId(ddl.id)} className={smallBtn}>
                      修改
                    </button>
                    <button type="button" onClick={() => remove(ddl)} className={`${smallBtn} text-red-600 dark:text-red-400`}>
                      删除
                    </button>
                  </div>
                )
            : undefined
        }
      />

      <CalendarSubscribe boardId={board.id} />

      <p className="mt-6 px-1 text-xs text-zinc-500 dark:text-zinc-400">打勾只保存在这台设备上 · 时间均为北京时间</p>

      {editCode && (
        <DangerZone
          board={board}
          onDelete={async () => {
            await deleteBoard(board.id, editCode).catch(handleError);
            forgetEditCode(board.id);
            forgetBoard(board.id);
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
    <form onSubmit={submit} className={`mb-8 flex flex-col gap-4 p-5 ${card}`}>
      <label className="flex flex-col gap-1.5 text-sm text-zinc-600 dark:text-zinc-300">
        编辑码
        <input
          aria-label="编辑码"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          autoFocus
          placeholder="建看板时拿到的那串字母和数字"
          className={`${inputBox} font-mono`}
        />
      </label>
      <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
        <input
          type="checkbox"
          aria-label="在这台设备记住编辑码"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
          className="h-4 w-4 shrink-0 accent-violet-600"
        />
        在这台设备记住编辑码（公用电脑勿选）
      </label>
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={!code.trim() || busy} className={`flex-1 ${primaryBtn}`}>
          {busy ? "正在验证…" : "进入编辑"}
        </button>
        <button type="button" onClick={onCancel} className={secondaryBtn}>
          取消
        </button>
      </div>
    </form>
  );
}

/** 页面最下方的危险操作：忘记编辑码；删除整个看板（屏幕中间弹窗，要求再输一遍班级名） */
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

  function close() {
    if (busy) return;
    setOpen(false);
    setTyped("");
    setError("");
  }

  // 弹窗打开时按 Esc 关闭
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) {
        setOpen(false);
        setTyped("");
        setError("");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy]);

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
    <section className="mt-14 flex flex-col items-start gap-5 border-t border-zinc-200 pt-6 dark:border-zinc-800">
      <button type="button" onClick={onForgetCode} className="py-1 text-sm text-zinc-600 underline dark:text-zinc-400">
        在这台设备上忘记编辑码
      </button>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-lg border border-red-300 px-3.5 py-2 text-sm text-red-600 active:bg-red-50 dark:border-red-900 dark:text-red-400 dark:active:bg-red-950/40"
      >
        删除整个看板
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={close}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-board-title"
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-sm p-5 ${card}`}
          >
            <h2 id="delete-board-title" className="text-lg font-semibold">
              删除整个看板？
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
              将删除看板和里面的全部 {board.ddls.length} 条 DDL，<strong>无法恢复</strong>。请输入班级名“
              <span className="font-semibold">{board.name}</span>”确认。
            </p>
            <input
              aria-label="输入班级名确认删除"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              autoFocus
              className={`mt-4 ${inputBox}`}
            />
            {error && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={confirmDelete}
                disabled={!matches || busy}
                className="flex-1 rounded-xl bg-red-600 px-4 py-3 text-base font-medium text-white active:bg-red-700 disabled:bg-zinc-200 disabled:text-zinc-400 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500"
              >
                {busy ? "正在删除…" : "永久删除"}
              </button>
              <button type="button" onClick={close} className={secondaryBtn}>
                取消
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
