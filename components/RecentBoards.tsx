"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { calendarDaysLeft, formatDueShort, type Ddl } from "./ddl-time";
import { sortAndGroup } from "./DdlList";
import { XIcon } from "./icons";
import { forgetBoard, useRecentBoards, type RecentBoard } from "./recent-boards";
import { card } from "./ui-styles";

/** 首页的"我的看板"：这台设备上建过或打开过的看板，瀑布流排列 */
export default function RecentBoards() {
  const boards = useRecentBoards();
  if (boards === null) return null; // 还在服务端，等浏览器读到本机记录再显示

  return (
    <section className="mt-10">
      <div className="mb-3 flex items-baseline justify-between px-1">
        <h2 className="text-xs font-bold text-muted">我的看板</h2>
        {boards.length > 0 && <span className="text-xs text-faint">只记在这台设备上</span>}
      </div>
      {boards.length === 0 ? (
        <EmptyBoards />
      ) : (
        // 瀑布流：按列排，卡片高度随内容变化
        <div className="columns-2 gap-3 sm:columns-3">
          {boards.map((b, i) => (
            <BoardCard key={b.id} board={b} index={i} />
          ))}
        </div>
      )}
    </section>
  );
}

type Summary =
  | { state: "loading" }
  | { state: "missing" }
  | { state: "error" }
  | { state: "ok"; total: number; today: number; soon: number; todo: number; next?: { when: string; text: string } };

/** 读取一个看板，算出今天几项、3 天内几项、还有几项没完成、最近一条（已打勾的不算） */
function useSummary(id: string): Summary {
  const [summary, setSummary] = useState<Summary>({ state: "loading" });
  useEffect(() => {
    let alive = true;
    fetch(`/api/boards/${encodeURIComponent(id)}`)
      .then(async (res) => {
        if (!alive) return;
        if (res.status === 404 || res.status === 400) return setSummary({ state: "missing" });
        if (!res.ok) return setSummary({ state: "error" });
        const data = (await res.json()) as { ddls: Ddl[] };
        let done = new Set<string>();
        try {
          done = new Set(JSON.parse(localStorage.getItem(`ddl-board:done:${id}`) ?? "[]"));
        } catch {
          // 打勾记录读不出来就当都没完成
        }
        const now = Date.now();
        const { groups } = sortAndGroup(data.ddls, now);
        const open = [...groups.today, ...groups.week, ...groups.later].filter((x) => !done.has(x.ddl.id));
        const first = open[0];
        setSummary({
          state: "ok",
          total: data.ddls.length,
          today: open.filter((x) => calendarDaysLeft(x.dueMs, now) === 0).length,
          soon: open.filter((x) => {
            const d = calendarDaysLeft(x.dueMs, now);
            return d >= 1 && d <= 3;
          }).length,
          todo: open.length,
          next: first && {
            when: (calendarDaysLeft(first.dueMs, now) === 0 ? "今天 " : "") + formatDueShort(first.dueMs, now),
            text: `${first.ddl.course}：${first.ddl.content}`,
          },
        });
      })
      .catch(() => alive && setSummary({ state: "error" }));
    return () => {
      alive = false;
    };
  }, [id]);
  return summary;
}

function timeAgo(at: number): string {
  const min = Math.floor((Date.now() - at) / 60000);
  if (min < 1) return "刚刚";
  if (min < 60) return `${min} 分钟前`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} 小时前`;
  const d = Math.floor(h / 24);
  return d === 1 ? "昨天" : `${d} 天前`;
}

const chip = "rounded-full px-2 py-0.5 text-[11px] font-bold";

function BoardCard({ board, index }: { board: RecentBoard; index: number }) {
  const s = useSummary(board.id);
  const [leaving, setLeaving] = useState(false);
  const [ago, setAgo] = useState("");

  // "几小时前"依赖当前时间，放到浏览器里再算，避免服务端和浏览器显示不一致
  useEffect(() => {
    const t = setTimeout(() => setAgo(timeAgo(board.at)), 0);
    return () => clearTimeout(t);
  }, [board.at]);

  function remove() {
    setLeaving(true);
    setTimeout(() => forgetBoard(board.id), 300); // 等缩小淡出动画播完再移除
  }

  return (
    <div
      className={`${card} lit rise mb-3 break-inside-avoid transition-transform duration-200 [@media(hover:hover)]:hover:-translate-y-0.5 ${
        leaving ? "leaving" : ""
      }`}
      style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}
    >
      <Link href={`/b/${board.id}`} className="press block rounded-[22px] p-4 pr-9">
        <p className="break-words text-[15px] font-bold leading-snug">{board.name}</p>

        {s.state === "loading" && (
          <div className="mt-3 flex gap-1.5" aria-label="正在读取">
            <span className="h-4 w-12 animate-pulse rounded-full bg-glass-strong" />
            <span className="h-4 w-10 animate-pulse rounded-full bg-glass-strong" />
          </div>
        )}
        {s.state === "missing" && <p className="mt-2 text-xs text-faint">这个看板已经不存在了</p>}
        {s.state === "error" && <p className="mt-2 text-xs text-faint">暂时读不到，点开看看</p>}
        {s.state === "ok" && (
          <>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {s.today > 0 && <span className={`${chip} bg-danger-soft text-danger`}>今天 {s.today}</span>}
              {s.soon > 0 && <span className={`${chip} bg-warn-soft text-warn`}>3 天内 {s.soon}</span>}
              <span className={`${chip} bg-glass-strong text-muted`}>{s.total === 0 ? "还没有 DDL" : s.todo > 0 ? `待办 ${s.todo}` : "都完成了"}</span>
            </div>
            {s.next && (
              <div className="mt-3 border-t border-edge pt-2.5 text-xs text-muted">
                {s.next.when}
                <p className="mt-0.5 break-words text-[13px] font-semibold leading-snug text-foreground">{s.next.text}</p>
              </div>
            )}
          </>
        )}
        {ago && <p className="mt-2.5 text-[11px] text-faint">{ago}打开</p>}
      </Link>
      <button
        type="button"
        onClick={remove}
        aria-label={`从列表移除：${board.name}`}
        title="从列表移除（不会删除看板）"
        className="press absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full text-faint"
      >
        <XIcon className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

/** 还没有看板时的空状态 */
function EmptyBoards() {
  return (
    <div className={`${card} rise px-6 py-8 text-center`}>
      <svg className="float mx-auto mb-4" width="120" height="92" viewBox="0 0 120 92" fill="none" aria-hidden="true">
        <rect x="30" y="8" width="62" height="74" rx="12" fill="var(--glass-strong)" stroke="var(--edge)" transform="rotate(8 61 45)" />
        <rect x="22" y="12" width="62" height="74" rx="12" fill="var(--glass-strong)" stroke="var(--edge)" transform="rotate(-6 53 49)" />
        <rect x="28" y="10" width="62" height="74" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" strokeOpacity=".5" />
        <path d="M40 28h30M40 40h38M40 52h22" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" opacity=".7" />
        <circle cx="86" cy="74" r="12" fill="var(--accent)" />
        <path d="M86 68v12M80 74h12" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <p className="text-base font-bold">还没有看板</p>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">
        建一个，或打开同学发来的链接，
        <br />
        就会出现在这里。
      </p>
    </div>
  );
}
