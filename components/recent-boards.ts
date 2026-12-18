"use client";

// "我的看板"：这台设备上建过或打开过的看板，只存在本机 localStorage，不上传。
import { useMemo, useSyncExternalStore } from "react";

export type RecentBoard = { id: string; name: string; at: number };

const KEY = "ddl-board:recent";
const EVENT = "ddl-board:recent-change";
const MAX = 20;

function readRaw(): string {
  try {
    return localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function parse(raw: string): RecentBoard[] {
  try {
    const list: unknown = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list.filter(
      (x): x is RecentBoard => !!x && typeof x.id === "string" && typeof x.name === "string" && typeof x.at === "number",
    );
  } catch {
    return [];
  }
}

function write(list: RecentBoard[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {
    return;
  }
  window.dispatchEvent(new Event(EVENT));
}

/** 记下打开过的看板（放到最前面；班级名变了也会更新） */
export function rememberBoard(id: string, name: string) {
  const list = parse(readRaw()).filter((b) => b.id !== id);
  write([{ id, name, at: Date.now() }, ...list]);
}

export function forgetBoard(id: string) {
  write(parse(readRaw()).filter((b) => b.id !== id));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useRecentBoards(): RecentBoard[] {
  const raw = useSyncExternalStore(subscribe, readRaw, () => "[]");
  return useMemo(() => parse(raw), [raw]);
}
