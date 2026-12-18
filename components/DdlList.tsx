"use client";

import type { ReactNode } from "react";
import { CalendarPlusIcon, CheckIcon } from "./icons";
import { describeDue, formatDue, formatDueShort, groupOf, type Ddl, type Group, type Urgency } from "./ddl-time";
import { primaryBtn } from "./ui-styles";

// 右侧剩余时间：今天红、3 天内橙用胶囊标签突出；更远的和过期的只用灰字，退到后面
const LABEL: Record<Urgency | "done", string> = {
  today: "rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700 dark:bg-red-950/70 dark:text-red-300",
  soon: "rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300",
  later: "text-sm text-zinc-500 dark:text-zinc-400",
  overdue: "text-sm text-zinc-500 dark:text-zinc-500",
  done: "rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700 dark:bg-green-950/70 dark:text-green-300",
};

const GROUP_TITLE: Record<Exclude<Group, "overdue">, string> = { today: "今天", week: "这周", later: "以后" };

type Item = { ddl: Ddl; dueMs: number };

type ItemProps = Item & {
  nowMs: number;
  done: boolean;
  onToggle: () => void;
  extra?: ReactNode; // 编辑模式下显示在卡片底部的按钮或表单
};

function DdlCard({ ddl, dueMs, nowMs, done, onToggle, extra }: ItemProps) {
  const { label, urgency } = describeDue(dueMs, nowMs);
  const overdue = urgency === "overdue";
  const today = urgency === "today" && !done;
  const tone = today
    ? "border-red-200 bg-red-50/70 dark:border-red-900/70 dark:bg-red-950/30"
    : overdue
      ? "border-zinc-200 bg-zinc-100/70 dark:border-zinc-800 dark:bg-zinc-900/40"
      : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900";
  return (
    <li className={`rounded-2xl border p-4 ${tone}`}>
      <div className={`flex items-center gap-4 ${done || overdue ? "opacity-60" : ""}`}>
        {/* 圆形勾选框：真正的 checkbox 视觉上隐藏，读屏和键盘照常可用 */}
        <label className="-m-2 flex shrink-0 cursor-pointer p-2">
          <input
            type="checkbox"
            checked={done}
            onChange={onToggle}
            aria-label={`标记已完成：${ddl.course} ${ddl.content}`}
            className="peer sr-only"
          />
          <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full border-[1.5px] border-zinc-400 bg-white text-white peer-checked:border-green-600 peer-checked:bg-green-600 peer-focus-visible:ring-2 peer-focus-visible:ring-violet-500 dark:border-zinc-500 dark:bg-transparent">
            {done && <CheckIcon />}
          </span>
        </label>
        <div className="min-w-0 flex-1">
          <p
            className={`break-words text-[15px] leading-snug ${done ? "line-through" : ""} ${
              overdue ? "text-zinc-600 dark:text-zinc-400" : "font-medium"
            }`}
          >
            {ddl.content}
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400" title={formatDue(dueMs)}>
            {ddl.course} · {formatDueShort(dueMs, nowMs)}
          </p>
        </div>
        <span className={`shrink-0 ${LABEL[done ? "done" : urgency]}`}>{done ? "已完成" : label}</span>
      </div>
      {extra}
    </li>
  );
}

type ListProps = {
  ddls: Ddl[];
  nowMs: number;
  doneIds: Set<string>;
  onToggle: (ddlId: string) => void;
  renderExtra?: (ddl: Ddl) => ReactNode; // 编辑模式下每条附加的内容
  onAddFirst?: () => void; // 空看板里"添加第一条"按钮
};

/** 把 DDL 按截止时间排序，未过期的按"今天 / 这周 / 以后"分组，过期的折叠在最下面 */
export function sortAndGroup(ddls: Ddl[], nowMs: number) {
  const items: Item[] = ddls
    .map((ddl) => ({ ddl, dueMs: Date.parse(ddl.dueAt) }))
    .filter((x) => !Number.isNaN(x.dueMs))
    .sort((a, b) => a.dueMs - b.dueMs); // 按时刻排序，不按字符串，避免时区偏移不同时排错
  const groups: Record<Group, Item[]> = { today: [], week: [], later: [], overdue: [] };
  for (const x of items) groups[groupOf(x.dueMs, nowMs)].push(x);
  groups.overdue.reverse(); // 最近过期的排前面
  return { items, groups };
}

export default function DdlList({ ddls, nowMs, doneIds, onToggle, renderExtra, onAddFirst }: ListProps) {
  const { items, groups } = sortAndGroup(ddls, nowMs);

  const card = (x: Item) => (
    <DdlCard
      key={x.ddl.id}
      {...x}
      nowMs={nowMs}
      done={doneIds.has(x.ddl.id)}
      onToggle={() => onToggle(x.ddl.id)}
      extra={renderExtra?.(x.ddl)}
    />
  );

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-dashed border-zinc-300 px-6 py-10 text-center dark:border-zinc-700">
        <CalendarPlusIcon className="h-10 w-10 text-zinc-400 dark:text-zinc-500" />
        <p className="mt-3 text-base">还没有 DDL</p>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">需要编辑码才能添加</p>
        {onAddFirst && (
          <button type="button" onClick={onAddFirst} className={`mt-5 ${primaryBtn}`}>
            添加第一条 DDL
          </button>
        )}
      </div>
    );
  }

  const upcoming = (["today", "week", "later"] as const).filter((g) => groups[g].length > 0);

  return (
    <div className="flex flex-col gap-8">
      {upcoming.length === 0 && (
        <p className="py-6 text-center text-zinc-500 dark:text-zinc-400">最近没有要交的，休息一下吧</p>
      )}
      {upcoming.map((g) => (
        <section key={g}>
          <h2
            className={`mb-3 px-1 text-xs font-semibold ${
              g === "today" ? "text-red-600 dark:text-red-400" : "text-zinc-600 dark:text-zinc-300"
            }`}
          >
            {GROUP_TITLE[g]}
            <span className="ml-1.5 font-normal text-zinc-400 dark:text-zinc-500">{groups[g].length}</span>
          </h2>
          <ul className="flex flex-col gap-3">{groups[g].map(card)}</ul>
        </section>
      ))}
      {groups.overdue.length > 0 && (
        <details className="group">
          <summary className="-mx-1 cursor-pointer select-none rounded-lg px-2 py-2.5 text-xs font-semibold text-zinc-500 active:bg-zinc-100 dark:text-zinc-400 dark:active:bg-zinc-900">
            已过期 {groups.overdue.length} 条
            <span className="ml-1 font-normal group-open:hidden">（点开查看）</span>
          </summary>
          <ul className="mt-2 flex flex-col gap-3">{groups.overdue.map(card)}</ul>
        </details>
      )}
    </div>
  );
}
