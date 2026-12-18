// 几个统一的按钮、输入框样式，保证各页面看起来一致。

/** 主按钮：紫色；不能点时统一变成灰底灰字（浅色、深色都清楚） */
export const primaryBtn =
  "rounded-xl bg-violet-600 px-4 py-3 text-base font-medium text-white active:bg-violet-700 " +
  "disabled:bg-zinc-200 disabled:text-zinc-400 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500";

/** 次要按钮：描边 */
export const secondaryBtn =
  "rounded-xl border border-zinc-300 px-4 py-3 text-base active:bg-zinc-100 dark:border-zinc-700 dark:active:bg-zinc-800";

/** 顶栏圆角小按钮（高 40px，手机好点） */
export const pillBtn =
  "flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-4 text-sm active:bg-zinc-100 " +
  "dark:border-zinc-700 dark:bg-zinc-900 dark:active:bg-zinc-800";

/** 输入框 */
export const inputBox =
  "w-full min-w-0 rounded-xl border border-zinc-300 bg-white px-3 py-3 text-base text-foreground outline-none " +
  "focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-950";

/** 白色卡片 */
export const card = "rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900";
