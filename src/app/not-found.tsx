import { connection } from "next/server";
import Link from "next/link";

/** 404 须动态渲染，才能带上 proxy 注入的 CSP nonce（静态页脚本会失效）。 */
export const instant = false;

export default async function NotFound() {
  await connection();

  return (
    <main
      un-min="h-dvh"
      un-flex="~"
      un-items="center"
      un-justify="center"
      un-bg="np-bg-soft"
      un-p="6"
    >
      <div un-flex="~ col" un-items="center" un-gap="8" un-text="center">
        <h1
          un-m="0"
          un-flex="~"
          un-justify="center"
          un-items="center"
          un-text="np-green-deep"
          un-leading="none"
        >
          未找到
        </h1>
        <p un-m="0" un-text="[0.9375rem] np-muted" un-max="w-64">
          页面不存在或已移除。
        </p>
        <Link href="/" className="u-btn-primary">
          回到今日
        </Link>
      </div>
    </main>
  );
}
