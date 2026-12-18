// 和时间有关的小工具。页面一律按北京时间（UTC+8）显示，不跟随访客设备的时区。

export type Ddl = {
  id: string;
  course: string;
  content: string;
  dueAt: string; // 带时区偏移，如 2026-12-20T23:59:00+08:00
};

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const BEIJING_OFFSET = 8 * HOUR;
const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

/** 某一时刻在北京时间是"第几天"（从 1970-01-01 算起），用来比较两个时刻差几个日历日 */
function beijingDayNumber(ms: number): number {
  return Math.floor((ms + BEIJING_OFFSET) / DAY);
}

/** 截止日比今天晚几个日历日：0 = 今天，1 = 明天，-1 = 昨天 */
export function calendarDaysLeft(dueMs: number, nowMs: number): number {
  return beijingDayNumber(dueMs) - beijingDayNumber(nowMs);
}

/** 显示用的截止时间，例如 "12月20日 周日 23:59" */
export function formatDue(dueMs: number): string {
  const d = new Date(dueMs + BEIJING_OFFSET); // 平移后用 UTC 读数，就是北京时间
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日 周${WEEKDAYS[d.getUTCDay()]} ${hh}:${mm}`;
}

export type Urgency = "overdue" | "today" | "soon" | "later";

/** 右侧显示的剩余时间（尽量短）和紧急程度 */
export function describeDue(dueMs: number, nowMs: number): { label: string; urgency: Urgency } {
  const days = calendarDaysLeft(dueMs, nowMs);
  if (dueMs < nowMs) {
    return { label: days === 0 ? "今天已截止" : `过期 ${-days} 天`, urgency: "overdue" };
  }
  if (days === 0) {
    const hours = Math.floor((dueMs - nowMs) / HOUR);
    return { label: hours >= 1 ? `${hours} 小时` : "不到 1 小时", urgency: "today" };
  }
  if (days === 1) return { label: "明天", urgency: "soon" };
  return { label: `${days} 天`, urgency: days <= 3 ? "soon" : "later" };
}

export type Group = "today" | "week" | "later" | "overdue";

/** 列表分组：今天 / 这周（7 天内）/ 以后 / 已过期 */
export function groupOf(dueMs: number, nowMs: number): Group {
  if (dueMs < nowMs) return "overdue";
  const days = calendarDaysLeft(dueMs, nowMs);
  if (days === 0) return "today";
  return days <= 6 ? "week" : "later";
}

/** 卡片上的短时间：今天只写时分，这周写"周四 23:59"，更远写"12月28日 23:59" */
export function formatDueShort(dueMs: number, nowMs: number): string {
  const d = new Date(dueMs + BEIJING_OFFSET);
  const hm = `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
  const days = calendarDaysLeft(dueMs, nowMs);
  if (days === 0) return hm;
  if (days >= 1 && days <= 6) return `周${WEEKDAYS[d.getUTCDay()]} ${hm}`;
  return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日 ${hm}`;
}

/** 把截止时间拆成北京时间的日期和时分，给表单的日期、时间输入框用 */
export function toBeijingParts(dueAt: string): { date: string; time: string } {
  const iso = new Date(Date.parse(dueAt) + BEIJING_OFFSET).toISOString(); // 平移后读 UTC 就是北京时间
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
}

/** 表单里的日期和时分（北京时间）拼成接口要的格式，例如 2026-12-20T23:59:00+08:00 */
export function fromBeijingParts(date: string, time: string): string {
  return `${date}T${time}:00+08:00`;
}
