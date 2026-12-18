"use client";

import { useSyncExternalStore } from "react";
import CopyButton from "./CopyButton";
import { CalendarIcon } from "./icons";
import { card } from "./ui-styles";

// 网址要在浏览器里才知道（本地预览是 localhost，线上是正式域名）
const noop = () => () => {};
const useOrigin = () => useSyncExternalStore(noop, () => location.origin, () => "");

/** 订阅到手机日历：webcal:// 链接直接唤起系统日历；安卓等不认 webcal 的复制 https 链接 */
export default function CalendarSubscribe({ boardId }: { boardId: string }) {
  const origin = useOrigin();
  const path = `/api/boards/${encodeURIComponent(boardId)}/calendar.ics`;
  const httpsUrl = origin ? origin + path : "";
  const webcalUrl = httpsUrl.replace(/^https?:/, "webcal:");

  return (
    <section className={`mt-8 p-5 ${card}`}>
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-accent-soft text-accent">
          <CalendarIcon />
        </div>
        <div>
          <h2 className="text-[15px] font-semibold">订阅到手机日历</h2>
          <p className="text-xs text-muted">看板有改动，日历会自动跟着变</p>
        </div>
      </div>
      <a
        href={webcalUrl || undefined}
        className="lg lg-accent press mt-4 block rounded-full pt-3 pb-[13px] text-center text-base font-semibold"
      >
        一键订阅（iPhone、Mac）
      </a>
      <p className="mt-4 text-xs leading-relaxed text-muted">
        安卓或电脑：复制下面的链接，在 Google 日历里选“添加日历 → 通过网址添加”。
      </p>
      <div className="mt-2 flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-2xl bg-glass-strong px-3 py-2.5 text-xs">
          {httpsUrl || path}
        </code>
        {httpsUrl && <CopyButton text={httpsUrl} label="复制链接" />}
      </div>
    </section>
  );
}
