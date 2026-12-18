"use client";

import { useState, type FormEvent } from "react";
import type { DdlInput } from "./api-client";
import { fromBeijingParts, toBeijingParts, type Ddl } from "./ddl-time";
import { card, inputBox, primaryBtn, secondaryBtn } from "./ui-styles";

type Props = {
  initial?: Ddl; // 有值 = 修改，没有 = 新增
  submitLabel: string;
  onSubmit: (input: DdlInput) => Promise<void>;
  onCancel?: () => void;
  inCard?: boolean; // 放在卡片里时不再画外框
};

const field = inputBox;

const labelCls = "flex flex-col gap-1.5 text-sm text-zinc-600 dark:text-zinc-300";

const len = (s: string) => [...s.trim()].length;

/** 新增或修改一条 DDL 的表单。时间一律按北京时间填写。 */
export default function DdlForm({ initial, submitLabel, onSubmit, onCancel, inCard = false }: Props) {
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
    <form
      onSubmit={submit}
      className={`flex flex-col gap-4 ${inCard ? "" : `${card} p-5`}`}
    >
      <label className={labelCls}>
        课程
        <input aria-label="课程" value={course} onChange={(e) => setCourse(e.target.value)} placeholder="例如：高等数学" className={field} />
      </label>
      <label className={labelCls}>
        内容
        <input aria-label="内容" value={content} onChange={(e) => setContent(e.target.value)} placeholder="例如：第三章习题" className={field} />
      </label>
      {/* 手机上日期和时间上下排，避免时间框太窄、分钟被截掉；宽屏再并排 */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[3fr_2fr]">
        <label className={labelCls}>
          截止日期
          <input aria-label="截止日期" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={field} />
        </label>
        <label className={labelCls}>
          截止时间
          <input aria-label="截止时间" type="time" value={time} onChange={(e) => setTime(e.target.value)} className={field} />
        </label>
      </div>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">按北京时间填写</p>
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={busy}
          className={`flex-1 ${primaryBtn}`}
        >
          {busy ? "正在保存…" : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className={secondaryBtn}>
            取消
          </button>
        )}
      </div>
    </form>
  );
}
