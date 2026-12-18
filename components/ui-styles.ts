// 统一的玻璃风格按钮、输入框、卡片样式（具体效果见 app/globals.css 里的 .glass、.btn-primary 等）

/** 主按钮：紫蓝渐变胶囊；不能点时变成淡玻璃灰字 */
export const primaryBtn = "btn-primary press rounded-full px-5 py-3 text-base font-semibold";

/** 次要按钮：玻璃胶囊 */
export const secondaryBtn = "glass press rounded-full px-5 py-3 text-base";

/** 顶栏圆角小按钮（高 40px，手机好点） */
export const pillBtn = "glass lit press flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm";

/** 输入框 */
export const inputBox =
  "glass w-full min-w-0 rounded-2xl px-4 py-3 text-base text-foreground outline-none placeholder:text-faint " +
  "focus:border-accent";

/** 玻璃卡片 */
export const card = "glass rounded-[22px]";
