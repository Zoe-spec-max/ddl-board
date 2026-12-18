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
      className="lg press shrink-0 rounded-full px-4 pt-2.5 pb-[11px] text-sm"
    >
      {state === "done" ? "已复制" : state === "failed" ? "请长按复制" : label}
    </button>
  );
}
