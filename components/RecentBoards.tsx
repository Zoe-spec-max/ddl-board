"use client";

import Link from "next/link";
import { ChevronIcon, XIcon } from "./icons";
import { forgetBoard, useRecentBoards } from "./recent-boards";

/** 首页的"我的看板"：这台设备上建过或打开过的看板 */
export default function RecentBoards() {
  const boards = useRecentBoards();
  if (boards.length === 0) return null;

  return (
    <section className="mt-12">
      <h2 className="mb-3 px-1 text-xs text-zinc-500 dark:text-zinc-400">我的看板</h2>
      <ul className="divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
        {boards.map((b) => (
          <li key={b.id} className="flex items-center">
            <Link
              href={`/b/${b.id}`}
              className="flex min-w-0 flex-1 items-center justify-between gap-3 px-4 py-3.5 active:bg-zinc-50 dark:active:bg-zinc-800"
            >
              <span className="truncate text-[15px]">{b.name}</span>
              <ChevronIcon className="h-4 w-4 shrink-0 text-zinc-400" />
            </Link>
            <button
              type="button"
              onClick={() => forgetBoard(b.id)}
              aria-label={`从列表移除：${b.name}`}
              title="从列表移除（不会删除看板）"
              className="flex h-12 w-11 shrink-0 items-center justify-center text-zinc-400 active:bg-zinc-50 dark:active:bg-zinc-800"
            >
              <XIcon />
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 px-1 text-xs text-zinc-400 dark:text-zinc-500">只记在这台设备上；移除不会删除看板</p>
    </section>
  );
}
