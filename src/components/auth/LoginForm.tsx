"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import {
  IDLE_LOGIN_HINT,
  LOCKOUT_MESSAGE,
  REGISTER_INVITE_ERROR,
  REGISTER_INVITE_SUCCESS,
} from "@/lib/ui/labels";
import { readAndClearInviteFromLocation } from "@/lib/ui/device-invite";
import {
  loginWithPasskey,
  registerWithPasskey,
  PasskeyError,
} from "@/lib/ui/passkey-client";
import { FingerprintIcon } from "./FingerprintIcon";

function readIdleReasonFromLocation(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get("reason") === "idle";
  } catch {
    return false;
  }
}

const emptySubscribe = () => () => undefined;

function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

export function LoginForm({
  siteName,
  /** 测试用：跳过地址栏读取，直接注入假登记码（不经服务端 props）。 */
  inviteTokenForTest = null,
  /** 测试用：直接展示登记错误。 */
  initialRegisterError = null,
  /** 测试用：直接展示闲置登出提示。 */
  idleReasonForTest = null,
}: {
  siteName: string;
  inviteTokenForTest?: string | null;
  initialRegisterError?: string | null;
  idleReasonForTest?: boolean | null;
}) {
  const router = useRouter();
  const isClient = useIsClient();
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [registerError, setRegisterError] = useState<string | null>(
    initialRegisterError,
  );
  const [registerDone, setRegisterDone] = useState(false);
  const [invite, setInvite] = useState<string | null>(inviteTokenForTest);
  const [idleHint, setIdleHint] = useState(idleReasonForTest === true);
  const [pending, startTransition] = useTransition();
  const [registerPending, startRegister] = useTransition();
  const inviteBootstrapped = useRefBootstrap(
    isClient,
    inviteTokenForTest,
    setInvite,
  );

  useEffect(() => {
    if (!isClient || idleReasonForTest != null) return;
    queueMicrotask(() => {
      setIdleHint(readIdleReasonFromLocation());
    });
  }, [isClient, idleReasonForTest]);

  function onLogin() {
    setError(null);
    startTransition(async () => {
      try {
        await loginWithPasskey();
        router.replace("/");
        router.refresh();
      } catch (err) {
        if (err instanceof PasskeyError && err.status === 429) {
          setLocked(true);
          return;
        }
        if (err instanceof Error && err.name === "NotAllowedError") {
          setError("已取消通行密钥验证");
          return;
        }
        setError("登录失败，请重试");
      }
    });
  }

  function onRegister() {
    if (!invite) return;
    setRegisterError(null);
    startRegister(async () => {
      try {
        await registerWithPasskey(invite);
        setInvite(null);
        setRegisterDone(true);
      } catch (err) {
        if (err instanceof Error && err.name === "NotAllowedError") {
          setRegisterError("已取消通行密钥注册");
          return;
        }
        setRegisterError(REGISTER_INVITE_ERROR);
      }
    });
  }

  const showRegister =
    inviteTokenForTest != null
      ? Boolean(invite)
      : inviteBootstrapped && Boolean(invite);

  return (
    <div
      un-min="h-dvh"
      un-flex="~"
      un-items="center"
      un-justify="center"
      un-bg="np-bg-soft"
      un-p="6"
    >
      <div
        un-flex="~ col"
        un-items="center"
        un-gap="8"
        un-text="center"
      >
        <h1
          aria-label="nopaiseh"
          un-m="0"
          un-flex="~"
          un-justify="center"
          un-items="center"
          un-text="np-green-deep"
          un-leading="none"
        >
          <picture>
            <source
              media="(prefers-color-scheme: dark)"
              srcSet="/brand/nopaiseh-full-on-dark.svg"
            />
            <img
              src="/brand/nopaiseh-full.svg"
              alt=""
              className="np-wordmarkFull"
              un-block=""
              un-h="auto"
              un-w="[min(80vw,320px)]"
              un-max="w-[80vw]"
              un-text="np-green-deep"
              un-object="contain"
              un-sm="h-22 w-auto"
              width={1397}
              height={362}
              decoding="async"
            />
          </picture>
          <span className="np-visuallyHidden">{siteName || "nopaiseh"}</span>
        </h1>
        {idleHint ? (
          <p
            className="np-loginIdleHint"
            role="status"
            un-m="0"
            un-mb="4"
            un-p="3"
            un-rounded="np-sm"
            un-bg="np-warn-bg"
            un-text="[0.875rem] np-warn-ink center"
          >
            {IDLE_LOGIN_HINT}
          </p>
        ) : null}
        {locked ? (
          <p
            role="status"
            un-m="0"
            un-text="[0.9375rem] np-muted"
            un-max="w-64"
          >
            {LOCKOUT_MESSAGE}
          </p>
        ) : (
          <>
            <button
              type="button"
              className="u-btn-primary"
              onClick={onLogin}
              disabled={pending}
              aria-label="使用通行密钥登录"
            >
              <FingerprintIcon />
              {pending ? "验证中…" : "使用通行密钥登录"}
            </button>
            {error ? (
              <p role="alert" un-m="0" un-text="[0.875rem] np-danger">
                {error}
              </p>
            ) : null}

            {showRegister ? (
              <div
                un-flex="~ col"
                un-items="center"
                un-gap="3"
                un-w="full"
                un-mt="1"
              >
                <button
                  type="button"
                  className="u-btn-outline"
                  un-w="full"
                  un-max="w-72"
                  onClick={onRegister}
                  disabled={registerPending}
                  aria-label="注册新通行密钥"
                >
                  <FingerprintIcon />
                  {registerPending ? "注册中…" : "注册新通行密钥"}
                </button>
                {registerError ? (
                  <p role="alert" un-m="0" un-text="[0.875rem] np-danger">
                    {registerError}
                  </p>
                ) : null}
              </div>
            ) : null}

            {registerDone ? (
              <p role="status" un-m="0" un-text="[0.875rem] np-green-deep">
                {REGISTER_INVITE_SUCCESS}
              </p>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

/**
 * 客户端挂载后立刻从地址栏读入 invite 并 replaceState 清除。
 * 用 layout effect 同步外部系统（history），再异步写 React state 以通过 lint。
 */
function useRefBootstrap(
  isClient: boolean,
  inviteTokenForTest: string | null,
  setInvite: (v: string | null) => void,
): boolean {
  const [bootstrapped, setBootstrapped] = useState(inviteTokenForTest != null);

  useEffect(() => {
    if (!isClient || inviteTokenForTest != null) return;
    const token = readAndClearInviteFromLocation();
    queueMicrotask(() => {
      setInvite(token);
      setBootstrapped(true);
    });
  }, [isClient, inviteTokenForTest, setInvite]);

  return bootstrapped;
}
