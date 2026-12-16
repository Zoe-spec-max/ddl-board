import { describeDue, formatDue, type Ddl, type Urgency } from "./ddl-time";

// 不同紧急程度的标签颜色（浅色 / 深色模式各一套）
const BADGE: Record<Urgency, string> = {
  today: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
  soon: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  later: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
  overdue: "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400",
};

function DdlItem({ ddl, dueMs, nowMs }: { ddl: Ddl; dueMs: number; nowMs: number }) {
  const { label, urgency } = describeDue(dueMs, nowMs);
  return (
    <li
      className={`rounded-xl border p-4 ${
        urgency === "today"
          ? "border-red-300 dark:border-red-800"
          : "border-zinc-200 dark:border-zinc-800"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-sm text-zinc-600 dark:text-zinc-400">{ddl.course}</span>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${BADGE[urgency]}`}>
          {label}
        </span>
      </div>
      <p className="mt-1 break-words text-base font-medium">{ddl.content}</p>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">截止：{formatDue(dueMs)}</p>
    </li>
  );
}

/** DDL 列表：按截止时间排序，未过期的在上面，过期的折叠在最下面 */
export default function DdlList({ ddls, nowMs }: { ddls: Ddl[]; nowMs: number }) {
  // 按时刻（毫秒）排序，不按字符串排，这样不同时区偏移也不会排错
  const items = ddls
    .map((ddl) => ({ ddl, dueMs: Date.parse(ddl.dueAt) }))
    .filter((x) => !Number.isNaN(x.dueMs))
    .sort((a, b) => a.dueMs - b.dueMs);

  const upcoming = items.filter((x) => x.dueMs >= nowMs);
  const overdue = items.filter((x) => x.dueMs < nowMs).reverse(); // 最近过期的排前面

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 p-8 text-center text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
        <p className="text-base">还没有 DDL</p>
        <p className="mt-1 text-sm">有编辑码的同学可以添加第一条</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {upcoming.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {upcoming.map((x) => (
            <DdlItem key={x.ddl.id} ddl={x.ddl} dueMs={x.dueMs} nowMs={nowMs} />
          ))}
        </ul>
      ) : (
        <p className="text-center text-zinc-600 dark:text-zinc-400">最近没有要交的，休息一下吧</p>
      )}

      {overdue.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer select-none py-2 text-sm text-zinc-600 dark:text-zinc-400">
            已过期 {overdue.length} 条
            <span className="ml-1 group-open:hidden">（点开查看）</span>
          </summary>
          <ul className="mt-2 flex flex-col gap-3 opacity-70">
            {overdue.map((x) => (
              <DdlItem key={x.ddl.id} ddl={x.ddl} dueMs={x.dueMs} nowMs={nowMs} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
