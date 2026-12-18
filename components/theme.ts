// 深浅模式：跟随系统 / 浅色 / 深色，选择存在本机 localStorage。

export type ThemeChoice = "system" | "light" | "dark";
export const THEME_KEY = "ddl-board:theme";
export const THEME_EVENT = "ddl-board:theme-change";

/**
 * 放在 <head> 里、页面画出来之前执行的小脚本：按保存的选择给 <html> 加上 dark 类，
 * 避免打开页面时先闪一下白再变黑。
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");var d=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light"}catch(e){}})()`;

export function readTheme(): ThemeChoice {
  try {
    const t = localStorage.getItem(THEME_KEY);
    return t === "light" || t === "dark" ? t : "system";
  } catch {
    return "system";
  }
}

/** 按选择给 <html> 加或去掉 dark 类 */
export function applyTheme(choice: ThemeChoice) {
  const dark = choice === "dark" || (choice === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
}

export function saveTheme(choice: ThemeChoice) {
  try {
    if (choice === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, choice);
  } catch {
    // 存不了就只在本次生效
  }
  applyTheme(choice);
  window.dispatchEvent(new Event(THEME_EVENT));
}
