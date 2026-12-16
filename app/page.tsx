import CreateBoardForm from "@/components/CreateBoardForm";

// 首页：建一个新看板
export default function Home() {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">DDL 看板</h1>
      <p className="mt-2 text-base text-zinc-500 dark:text-zinc-400">
        班级作业和考试截止日期，一眼看出最近要交什么
      </p>
      <div className="mt-8">
        <CreateBoardForm />
      </div>
      <p className="mt-10 text-xs text-zinc-500 dark:text-zinc-400">
        拿到分享链接就能看；有编辑码才能改。不需要注册登录。
      </p>
    </main>
  );
}
