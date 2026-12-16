"use client";

// "我已完成"：只存在当前浏览器的 localStorage 里，不上传，换手机或清缓存就没了。
// 每个看板一个键：ddl-board:done:{看板编号}，值是已完成 DDL 编号的数组。
import { useCallback, useMemo, useSyncExternalStore } from "react";

const CHANGE_EVENT = "ddl-board:done-change"; // 同一个标签页内通知更新

function storageKey(boardId: string) {
  return `ddl-board:done:${boardId}`;
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange); // 其他标签页改了
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function readRaw(boardId: string): string {
  try {
    return localStorage.getItem(storageKey(boardId)) ?? "[]";
  } catch {
    return "[]"; // 隐私模式等情况下 localStorage 不可用
  }
}

export function useDoneIds(boardId: string) {
  // 服务端渲染时还没有 localStorage，先当作"都没完成"，到浏览器里再读取
  const raw = useSyncExternalStore(subscribe, () => readRaw(boardId), () => "[]");

  const doneIds = useMemo(() => {
    try {
      const parsed: unknown = JSON.parse(raw);
      return new Set(Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : []);
    } catch {
      return new Set<string>();
    }
  }, [raw]);

  const toggle = useCallback(
    (ddlId: string) => {
      const next = new Set(doneIds);
      if (next.has(ddlId)) next.delete(ddlId);
      else next.add(ddlId);
      try {
        localStorage.setItem(storageKey(boardId), JSON.stringify([...next]));
      } catch {
        return; // 存不进去就算了，不影响看列表
      }
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [boardId, doneIds],
  );

  return { doneIds, toggle };
}
