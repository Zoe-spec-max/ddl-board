// 统一样式（具体效果见 app/globals.css）：
// - 阅读卡 .glass：装文字的卡片，安静
// - 表镜液态玻璃 .lg：只给按钮和导航；.lg-accent 是主要操作
// - 输入框不画框线，用浅色调差托出（避免"框套框"）

/** 主要按钮：表镜液态玻璃 + 强调色文字 */
export const primaryBtn = "lg lg-accent press rounded-full px-5 pt-3 pb-[13px] text-base font-semibold";

/** 次要按钮 */
export const secondaryBtn = "lg press rounded-full px-5 pt-3 pb-[13px] text-base";

/** 顶栏胶囊按钮（高 40px，手机好点；带图标时左边收紧一点） */
export const pillBtn = "lg press flex h-10 shrink-0 items-center gap-1.5 rounded-full pl-3.5 pr-4 pb-px text-sm";

/** 输入框：浅色调底，无边框，聚焦时出现强调色细边 */
export const inputBox =
  "w-full min-w-0 rounded-2xl border border-transparent bg-glass-strong px-4 py-3 text-base text-foreground outline-none " +
  "placeholder:text-faint focus:border-accent";

/** 阅读卡 */
export const card = "glass rounded-[20px]";
