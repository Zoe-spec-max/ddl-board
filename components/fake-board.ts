// 假数据：接口接好之前用来看页面效果。时间都相对"现在"生成，
// 这样任何时候打开都能看到今天到期、明天、几天后、已过期几种情况。
// /b/demo 有数据，/b/empty 是空看板。
import type { Ddl } from "./ddl-time";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** 把毫秒时间写成带 +08:00 的字符串，和接口约定的格式一致 */
function toBeijingIso(ms: number): string {
  return new Date(ms + 8 * HOUR).toISOString().slice(0, 19) + "+08:00";
}

/** 北京时间某天的 23:59，dayOffset = 0 表示今天 */
function beijing2359(nowMs: number, dayOffset: number): number {
  const startOfToday = Math.floor((nowMs + 8 * HOUR) / DAY) * DAY - 8 * HOUR;
  return startOfToday + dayOffset * DAY + 23 * HOUR + 59 * 60 * 1000;
}

export function getFakeBoard(id: string, nowMs: number): { id: string; name: string; ddls: Ddl[] } {
  if (id === "empty") return { id, name: "示例班级（空）", ddls: [] };
  const ddls: Ddl[] = [
    { id: "d1", course: "大学英语", content: "提交第 6 单元作文", dueAt: toBeijingIso(beijing2359(nowMs, 5)) },
    { id: "d2", course: "高等数学", content: "第三章习题 3.1–3.4", dueAt: toBeijingIso(beijing2359(nowMs, 0)) },
    { id: "d3", course: "线性代数", content: "期中考试", dueAt: toBeijingIso(beijing2359(nowMs, 12)) },
    { id: "d4", course: "大学物理", content: "实验报告：单摆测重力加速度", dueAt: toBeijingIso(beijing2359(nowMs, 1)) },
    { id: "d5", course: "程序设计", content: "第 4 次上机作业", dueAt: toBeijingIso(beijing2359(nowMs, -2)) },
    { id: "d6", course: "思政", content: "读书笔记（一篇特别长的说明，用来看手机上能不能正常换行而不撑破布局）", dueAt: toBeijingIso(beijing2359(nowMs, 3)) },
    { id: "d7", course: "体育", content: "体测报名", dueAt: toBeijingIso(nowMs - 3 * HOUR) },
  ];
  return { id, name: "示例班级", ddls };
}

/** 读取看板并记下读取时刻；页面用这个时刻算"还剩几天"，保证服务端和浏览器显示一致 */
export async function loadBoard(id: string) {
  const nowMs = Date.now();
  return { board: getFakeBoard(id, nowMs), nowMs };
}
