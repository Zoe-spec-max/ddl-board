import CreateBoardForm from "@/components/CreateBoardForm";
import { CalendarIcon, CircleCheckIcon, LinkIcon, LockIcon } from "@/components/icons";
import RecentBoards from "@/components/RecentBoards";
import ThemeToggle from "@/components/ThemeToggle";

// 首页：介绍 + 建看板 + 我的看板
export default function Home() {
  return (
    <main className="mx-auto w-full max-w-xl px-5 pb-16 pt-6">
      <div className="flex justify-end">
        <ThemeToggle />
      </div>
      <div className="mt-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
        <CalendarIcon />
      </div>
      <h1 className="mt-5 text-[28px] font-semibold tracking-tight">DDL 看板</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
        全班的作业和考试截止时间放在一处，一眼看出最近要交什么。
      </p>
      <div className="mt-8">
        <CreateBoardForm />
      </div>
      <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-zinc-500 dark:text-zinc-400">
        <span className="flex items-center gap-1.5">
          <LinkIcon /> 拿到链接就能看
        </span>
        <span className="flex items-center gap-1.5">
          <LockIcon /> 有编辑码才能改
        </span>
        <span className="flex items-center gap-1.5">
          <CircleCheckIcon /> 不用注册登录
        </span>
      </div>
      <RecentBoards />
    </main>
  );
}
