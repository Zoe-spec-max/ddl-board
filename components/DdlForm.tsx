"use client";

import { useState, type FormEvent } from "react";
import type { DdlInput } from "./api-client";
import { fromBeijingParts, toBeijingParts, type Ddl } from "./ddl-time";

type Props = {
  initial?: Ddl; // 有值 = 修改，没有 = 新增
  submitLabel: string;
  onSubmit: (input: DdlInput) => Promise<void>;
  onCancel?: () => void;
};

const field =
  "w-full min-w-0 rounded-lg border border-zinc-300 bg-transparent px-3 py-2.5 text-base outline-none focus:border-zinc-500 dark:border-zinc-700";

const len = (s: string) => [...s.trim()].length;

/** 新增或修改一条 DDL 的表单。时间一律按北京时间填写。 */
export default function DdlForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const parts = initial ? toBeijingParts(initial.dueAt) : { date: "", time: "23:59" };
  const [course, setCourse] = useState(initial?.course ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [date, setDate] = useState(parts.date);
  const [time, setTime] = useState(parts.time);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const problem =
    len(course) === 0 ? "请填写课程" :
    len(course) > 40 ? "课程最多 40 个字" :
    len(content) === 0 ? "请填写内容" :
    len(content) > 200 ? "内容最多 200 个字" :
    !date ? "请选择截止日期" :
    !time ? "请选择截止时间" : "";

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (problem || busy) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onSubmit({ course: course.trim(), content: content.trim(), dueAt: fromBeijingParts(date, time) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存失败，请稍后再试。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
      <label className="flex flex-col gap-1 text-sm">
        课程
        <input aria-label="课程" value={course} onChange={(e) => setCourse(e.target.value)} placeholder="例如：高等数学" className={field} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        内容
        <input aria-label="内容" value={content} onChange={(e) => setContent(e.target.value)} placeholder="例如：第三章习题" className={field} />
      </label>
      {/* 空间不够时（例如在列表条目里修改）日期和时间自动换成上下两行 */}
      <div className="flex flex-wrap gap-3">
        <label className="flex min-w-[10rem] flex-[3] flex-col gap-1 text-sm">
          截止日期
          <input aria-label="截止日期" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={field} />
        </label>
        <label className="flex min-w-[7rem] flex-[2] flex-col gap-1 text-sm">
          时间
          <input aria-label="截止时间" type="time" value={time} onChange={(e) => setTime(e.target.value)} className={field} />
        </label>
      </div>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">按北京时间填写</p>
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={busy}
          className="flex-1 rounded-lg bg-zinc-900 px-4 py-2.5 text-base font-medium text-white disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900"
        >
          {busy ? "正在保存…" : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-lg border border-zinc-300 px-4 py-2.5 text-base dark:border-zinc-700">
            取消
          </button>
        )}
      </div>
    </form>
  );
}
