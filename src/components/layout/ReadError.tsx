"use client";

import { startTransition } from "react";
import { useRouter } from "next/navigation";

/**
 * 受保护路由读失败时的平静错误态。
 * 由 error.tsx 边界使用；重试时先 refresh 再 reset，以便 DB 恢复后拉新数据。
 */
export function runErrorRetry(
  router: { refresh: () => void },
  reset: () => void,
): void {
  startTransition(() => {
    router.refresh();
    reset();
  });
}

export function ReadError({
  reset,
  title = "暂时读不到数据",
  hint = "请稍后再试。",
}: {
  reset: () => void;
  title?: string;
  hint?: string;
}) {
  const router = useRouter();

  return (
    <div
      className="np-error"
      role="alert"
      un-min="h-60dvh"
      un-flex="~ col"
      un-items="center"
      un-justify="center"
      un-gap="3"
      un-px="5"
      un-py="8"
      un-text="center"
    >
      <h1 un-m="0" un-font="display bold" un-text="[1.35rem] np-ink">
        {title}
      </h1>
      <p un-m="0" un-text="[0.9375rem] np-muted">
        {hint}
      </p>
      <button
        type="button"
        className="np-errorRetry u-btn-primary"
        un-mt="2"
        un-py="2"
        un-text="[0.9375rem]"
        onClick={() => runErrorRetry(router, reset)}
      >
        重试
      </button>
    </div>
  );
}
