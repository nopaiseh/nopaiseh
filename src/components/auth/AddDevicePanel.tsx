"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import { createPortal } from "react-dom";
import {
  buildDeviceInviteUrl,
  copyTextToClipboard,
  getInviteLinkHint,
} from "@/lib/ui/device-invite";
import { ADD_DEVICE_ISSUE_ERROR } from "@/lib/ui/labels";
import { applyOverlayBackgroundInert } from "@/lib/ui/overlay-inert";
import { issueRegisterInviteWithPasskey, PasskeyError } from "@/lib/ui/passkey-client";
import { FingerprintIcon } from "./FingerprintIcon";

const emptySubscribe = () => () => undefined;

export function AddDevicePanel({
  open,
  onClose,
  /** 测试/预览用：直接展示假链接，不调用签发接口。 */
  initialInviteUrl = null,
  /** 测试/预览用：直接展示错误文案。 */
  initialError = null,
  /** 测试/预览用：假 expires_at，用于文案。 */
  initialExpiresAt = null,
  /** 测试用：跳过 portal，便于 renderToStaticMarkup。 */
  disablePortal = false,
}: {
  open: boolean;
  onClose: () => void;
  initialInviteUrl?: string | null;
  initialError?: string | null;
  initialExpiresAt?: string | null;
  disablePortal?: boolean;
}) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const copyRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(initialError);
  const [inviteUrl, setInviteUrl] = useState<string | null>(initialInviteUrl);
  const [expiresAt, setExpiresAt] = useState<string | null>(initialExpiresAt);
  const [copyStatus, setCopyStatus] = useState<string>("");
  const pendingRef = useRef(pending);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    pendingRef.current = pending;
    onCloseRef.current = onClose;
  }, [pending, onClose]);
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  useEffect(() => {
    if (!open) return;
    prevFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    (copyRef.current ?? closeRef.current)?.focus();
    const overlayCandidate = dialogRef.current?.closest(".np-overlay");
    const overlayEl =
      overlayCandidate instanceof HTMLElement ? overlayCandidate : null;
    const clearInert = applyOverlayBackgroundInert(true, overlayEl);
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !pendingRef.current) {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key === "Tab") {
        const focusables = Array.from(
          dialogRef.current?.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ) ?? [],
        );
        if (focusables.length === 0) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      clearInert();
      prevFocusRef.current?.focus?.();
    };
  }, [open]);

  useEffect(() => {
    if (open && inviteUrl) {
      copyRef.current?.focus();
    }
  }, [open, inviteUrl]);

  if (!open) return null;
  if (!disablePortal && !isClient) return null;

  function onIssue() {
    setError(null);
    setCopyStatus("");
    startTransition(async () => {
      try {
        const result = await issueRegisterInviteWithPasskey();
        setInviteUrl(buildDeviceInviteUrl(result.token));
        setExpiresAt(result.expires_at ?? null);
      } catch (err) {
        if (err instanceof PasskeyError && err.status === 429) {
          setError("尝试次数过多，请稍后再试");
          return;
        }
        if (err instanceof Error && err.name === "NotAllowedError") {
          setError("已取消通行密钥验证");
          return;
        }
        setError(ADD_DEVICE_ISSUE_ERROR);
      }
    });
  }

  async function onCopy() {
    if (!inviteUrl) return;
    const result = await copyTextToClipboard(inviteUrl);
    setCopyStatus(result === "copied" ? "已复制链接" : "复制失败，请手动选中复制");
  }

  const dialog = (
    <div
      className="np-overlay u-overlay"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !pending) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="u-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="u-handle" aria-hidden="true" />
        <h2 id={titleId} className="u-sheet-title">
          添加新设备
        </h2>
        <p className="u-what">
          验证当前通行密钥后，生成一条可在主域登记新密钥的一次性链接。
        </p>

        {error ? (
          <p className={`${"np-banner"} ${"np-bannerError"}`} role="alert">
            {error}
          </p>
        ) : null}

        {inviteUrl ? (
          <div un-mt="2" role="status">
            <p className="u-what">{getInviteLinkHint(expiresAt)}</p>
            <p
              un-mt="2"
              un-mb="3"
              un-max="w-full"
              un-break="words"
              un-wrap="anywhere"
            >
              <code
                un-block=""
                un-py="2"
                un-px="3"
                un-rounded="np-sm"
                un-bg="np-green-soft"
                un-text="[0.8rem] np-green-deep"
                un-leading="[1.45]"
                un-break="words"
                un-wrap="anywhere"
              >
                {inviteUrl}
              </code>
            </p>
            <div className={"np-actions"}>
              <button
                ref={copyRef}
                type="button"
                className={"np-btn"}
                aria-label="复制登记链接"
                onClick={() => void onCopy()}
              >
                <span className={"np-btnRow"}>复制链接</span>
              </button>
              <button
                type="button"
                className={`${"np-btn"} ${"np-btnGhost"}`}
                onClick={onClose}
              >
                <span className={"np-btnRow"}>关闭</span>
              </button>
            </div>
            <p className={"np-visuallyHidden"} aria-live="polite">
              {copyStatus}
            </p>
            {copyStatus ? (
              <p className={"np-copyStatus"} aria-hidden="true">
                {copyStatus}
              </p>
            ) : null}
          </div>
        ) : (
          <div className={"np-actions"}>
            <button
              type="button"
              className={"np-btn"}
              onClick={onIssue}
              disabled={pending}
              aria-label="验证通行密钥并生成登记链接"
            >
              <span className={"np-btnRow"}>
                <FingerprintIcon />
                {pending ? "验证中…" : "验证并生成链接"}
              </span>
              <span className={"np-btnHint"}>需通行密钥确认</span>
            </button>
            <button
              ref={closeRef}
              type="button"
              className={`${"np-btn"} ${"np-btnGhost"}`}
              onClick={onClose}
              disabled={pending}
            >
              <span className={"np-btnRow"}>取消</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );

  if (disablePortal) return dialog;

  // Portal 到 body：顶栏有 backdrop-filter，会让 fixed 相对 header 定位而顶出视口。
  return createPortal(dialog, document.body);
}
