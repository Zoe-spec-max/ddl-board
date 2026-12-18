"use client";

import { useEffect, useSyncExternalStore } from "react";
import { MonitorIcon, MoonIcon, SunIcon } from "./icons";
import { THEME_EVENT, applyTheme, readTheme, saveTheme, type ThemeChoice } from "./theme";

const NEXT: Record<ThemeChoice, ThemeChoice> = { system: "light", light: "dark", dark: "system" };
const LABEL: Record<ThemeChoice, string> = { system: "跟随系统", light: "浅色", dark: "深色" };

function subscribe(onChange: () => void) {
  window.addEventListener(THEME_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(THEME_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** 右上角的深浅模式按钮：点一下切到下一档（跟随系统 → 浅色 → 深色） */
export default function ThemeToggle() {
  const choice = useSyncExternalStore(subscribe, readTheme, () => "system" as ThemeChoice);

  // 跟随系统时，系统切换深浅色，页面也跟着变
  useEffect(() => {
    if (choice !== "system") return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [choice]);

  const Icon = choice === "light" ? SunIcon : choice === "dark" ? MoonIcon : MonitorIcon;
  return (
    <button
      type="button"
      onClick={() => saveTheme(NEXT[choice])}
      aria-label={`显示模式：${LABEL[choice]}，点击切换`}
      title={`显示模式：${LABEL[choice]}`}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-zinc-300 bg-white text-zinc-700 active:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:active:bg-zinc-800"
    >
      <Icon />
    </button>
  );
}
