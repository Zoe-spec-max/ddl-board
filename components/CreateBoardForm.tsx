"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import CopyButton from "./CopyButton";
import { saveEditCode } from "./edit-code-store";

type Created = { id: string; name: string; editCode: string; shareUrl: string };
type ApiError = { error?: { code?: string; message?: string } };

const MAX_NAME = 40;

export default function CreateBoardForm() {
  const [name, setName] = useState("");
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<Created | null>(null);

  const trimmed = name.trim();
  const tooLong = [...trimmed].length > MAX_NAME;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!trimmed || tooLong || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/boards", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as ApiError;
        setError(err.error?.message ?? "创建失败，请稍后再试。");
        return;
      }
      const data = (await res.json()) as Created;
      if (remember) saveEditCode(data.id, data.editCode);
      setCreated(data);
    } catch {
      setError("网络出错了，请检查网络后再试。");
    } finally {
      setBusy(false);
    }
  }

  if (created) {
    return (
      <div className="flex flex-col gap-5">
        <p className="text-base">
          看板 <span className="font-semibold">{created.name}</span> 建好了。
        </p>

        <section>
          <h2 className="text-sm font-medium">分享链接（发给同学，拿到就能看）</h2>
          <div className="mt-2 flex items-center gap-2">
            <code className="min-w-0 flex-1 break-all rounded-lg bg-zinc-100 px-3 py-2 text-sm dark:bg-zinc-800">
              {created.shareUrl}
            </code>
            <CopyButton text={created.shareUrl} />
          </div>
        </section>

        <section>
          <h2 className="text-sm font-medium">编辑码（有它才能增删改，别发到群里）</h2>
          <div className="mt-2 flex items-center gap-2">
            <code className="min-w-0 flex-1 break-all rounded-lg bg-zinc-100 px-3 py-2 font-mono text-sm tracking-wider dark:bg-zinc-800">
              {created.editCode}
            </code>
            <CopyButton text={created.editCode} />
          </div>
          <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
            编辑码<strong>只显示这一次</strong>，丢了无法找回。请现在复制保存到备忘录或收藏夹。
            {remember && "（这台设备已记住它，在这里改 DDL 不用再输入。）"}
          </p>
        </section>

        <Link
          href={`/b/${created.id}`}
          className="rounded-lg bg-zinc-900 px-4 py-3 text-center text-base font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          打开看板
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium">班级名称</span>
        <input
          aria-label="班级名称"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="例如：计科 2401 班"
          maxLength={MAX_NAME * 2}
          autoComplete="off"
          className="rounded-lg border border-zinc-300 bg-transparent px-3 py-3 text-base outline-none focus:border-zinc-500 dark:border-zinc-700"
        />
        {tooLong && <span className="text-sm text-red-600 dark:text-red-400">最多 {MAX_NAME} 个字</span>}
      </label>

      <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
        <input
          type="checkbox"
          aria-label="在这台设备上记住编辑码"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
          className="h-4 w-4 accent-zinc-900 dark:accent-zinc-100"
        />
        在这台设备上记住编辑码（公用电脑请取消）
      </label>

      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      <button
        type="submit"
        disabled={!trimmed || tooLong || busy}
        className="rounded-lg bg-zinc-900 px-4 py-3 text-base font-medium text-white disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {busy ? "正在创建…" : "建看板"}
      </button>
    </form>
  );
}
