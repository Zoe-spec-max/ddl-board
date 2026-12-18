"use client";

import { useState } from "react";

/** 复制按钮：点一下把文字复制到剪贴板，按钮上提示"已复制" */
export default function CopyButton({ text, label = "复制" }: { text: string; label?: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("done");
    } catch {
      setState("failed"); // 有的浏览器不允许，提示手动长按复制
    }
    setTimeout(() => setState("idle"), 2000);
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="shrink-0 rounded-xl border border-zinc-300 px-3 py-2.5 text-sm active:bg-zinc-100 dark:border-zinc-700 dark:active:bg-zinc-800"
    >
      {state === "done" ? "已复制" : state === "failed" ? "请长按复制" : label}
    </button>
  );
}
