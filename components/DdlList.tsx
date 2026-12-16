"use client";

import type { ReactNode } from "react";
import { describeDue, formatDue, type Ddl, type Urgency } from "./ddl-time";
import { useDoneIds } from "./use-done-ids";

// 不同紧急程度的标签颜色（浅色 / 深色模式各一套）
const BADGE: Record<Urgency | "done", string> = {
  today: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
  soon: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  later: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
  overdue: "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400",
  done: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
};

type ItemProps = {
  ddl: Ddl;
  dueMs: number;
  nowMs: number;
  done: boolean;
  onToggle: () => void;
  extra?: ReactNode; // 编辑模式下显示在条目底部的按钮或表单
};

function DdlItem({ ddl, dueMs, nowMs, done, onToggle, extra }: ItemProps) {
  const { label, urgency } = describeDue(dueMs, nowMs);
  const highlight = urgency === "today" && !done;
  return (
    <li
      className={`flex gap-3 rounded-xl border p-4 ${
        highlight ? "border-red-300 dark:border-red-800" : "border-zinc-200 dark:border-zinc-800"
      } ${done ? "opacity-60" : ""}`}
    >
      {/* 整个方框区域都可以点，手机上好按 */}
      <label className="-m-2 flex shrink-0 cursor-pointer items-start p-2">
        <input
          type="checkbox"
          checked={done}
          onChange={onToggle}
          aria-label={`标记已完成：${ddl.course} ${ddl.content}`}
          className="mt-0.5 h-5 w-5 cursor-pointer accent-green-600"
        />
      </label>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <span className="text-sm text-zinc-600 dark:text-zinc-400">{ddl.course}</span>
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${BADGE[done ? "done" : urgency]}`}
          >
            {done ? "已完成" : label}
          </span>
        </div>
        <p className={`mt-1 break-words text-base font-medium ${done ? "line-through" : ""}`}>
          {ddl.content}
        </p>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">截止：{formatDue(dueMs)}</p>
        {extra}
      </div>
    </li>
  );
}

type ListProps = {
  boardId: string;
  ddls: Ddl[];
  nowMs: number;
  renderExtra?: (ddl: Ddl) => ReactNode; // 编辑模式下每条附加的内容
};

/** DDL 列表：按截止时间排序，未过期的在上面，过期的折叠在最下面 */
export default function DdlList({ boardId, ddls, nowMs, renderExtra }: ListProps) {
  const { doneIds, toggle } = useDoneIds(boardId);

  // 按时刻（毫秒）排序，不按字符串排，这样不同时区偏移也不会排错
  const items = ddls
    .map((ddl) => ({ ddl, dueMs: Date.parse(ddl.dueAt) }))
    .filter((x) => !Number.isNaN(x.dueMs))
    .sort((a, b) => a.dueMs - b.dueMs);

  const upcoming = items.filter((x) => x.dueMs >= nowMs);
  const overdue = items.filter((x) => x.dueMs < nowMs).reverse(); // 最近过期的排前面
  const todo = upcoming.filter((x) => !doneIds.has(x.ddl.id)).length;

  const renderItem = (x: (typeof items)[number]) => (
    <DdlItem
      key={x.ddl.id}
      ddl={x.ddl}
      dueMs={x.dueMs}
      nowMs={nowMs}
      done={doneIds.has(x.ddl.id)}
      onToggle={() => toggle(x.ddl.id)}
      extra={renderExtra?.(x.ddl)}
    />
  );

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 p-8 text-center text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
        <p className="text-base">还没有 DDL</p>
        <p className="mt-1 text-sm">点右上角“编辑”，输入编辑码后就能添加第一条</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {upcoming.length > 0 ? (
        <section className="flex flex-col gap-3">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {todo > 0 ? `还有 ${todo} 项没完成` : "都完成了，休息一下吧"}
            <span className="ml-1 text-xs text-zinc-500 dark:text-zinc-400">（打勾只保存在这台设备上）</span>
          </p>
          <ul className="flex flex-col gap-3">{upcoming.map(renderItem)}</ul>
        </section>
      ) : (
        <p className="text-center text-zinc-600 dark:text-zinc-400">最近没有要交的，休息一下吧</p>
      )}

      {overdue.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer select-none py-2 text-sm text-zinc-600 dark:text-zinc-400">
            已过期 {overdue.length} 条
            <span className="ml-1 group-open:hidden">（点开查看）</span>
          </summary>
          <ul className="mt-2 flex flex-col gap-3 opacity-80">{overdue.map(renderItem)}</ul>
        </details>
      )}
    </div>
  );
}
