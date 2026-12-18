import Link from "next/link";

export default function BoardNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <h1 className="text-xl font-semibold">找不到这个看板</h1>
      <p className="mt-2 text-sm text-muted">链接可能抄错了，或者看板已经不存在。</p>
      <Link href="/" className="mt-6 text-sm text-accent underline">
        回到首页
      </Link>
    </main>
  );
}
