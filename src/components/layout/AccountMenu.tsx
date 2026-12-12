"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  ACCOUNT_MENU_LABEL,
  ADD_DEVICE_LABEL,
  LOGOUT_FAILED,
  LOGOUT_LABEL,
} from "@/lib/ui/labels";
import { logout } from "@/lib/ui/session-client";

/** 菜单项键盘导航：ArrowDown/Up 循环；Home/End。 */
export function nextMenuIndex(
  current: number,
  key: string,
  length: number,
): number {
  if (length <= 0) return 0;
  if (key === "Home") return 0;
  if (key === "End") return length - 1;
  if (key === "ArrowDown") return (current + 1) % length;
  if (key === "ArrowUp") return (current - 1 + length) % length;
  return current;
}

export function isMenuToggleKey(key: string): boolean {
  return key === "Enter" || key === " " || key === "Spacebar";
}

function UserGlyph() {
  return (
    <svg
      className="block"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="8.5" r="3.5" fill="currentColor" />
      <path
        d="M5 19.2c.8-3.2 3.5-5.2 7-5.2s6.2 2 7 5.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function AccountMenu({
  /** 无头像时展示的首字母；缺省用用户图标。 */
  initial = null,
  /** 测试用：初始展开菜单。 */
  initiallyOpen = false,
  /** 测试用：跳过 portal，便于 renderToStaticMarkup。 */
  disablePortal = false,
  /** 测试用：替换 logout，避免真实跳转。返回 false 表示失败。 */
  onLogout = null,
  /** 测试用：直接展示登出失败文案。 */
  initialError = null,
  /** 打开「添加新设备」面板（由 TopNav 注入）。 */
  onAddDevice = null,
}: {
  initial?: string | null;
  initiallyOpen?: boolean;
  disablePortal?: boolean;
  onLogout?: (() => boolean | Promise<boolean>) | null;
  initialError?: string | null;
  onAddDevice?: (() => void) | null;
}) {
  const menuId = useId();
  const triggerId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [open, setOpen] = useState(initiallyOpen);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  const close = useCallback(() => {
    setOpen(false);
    queueMicrotask(() => triggerRef.current?.focus());
  }, []);

  const openMenu = useCallback(() => {
    setOpen(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  useEffect(() => {
    if (!open) return;
    const first = itemRefs.current[0];
    queueMicrotask(() => first?.focus());
  }, [open]);

  function handleAddDevice() {
    // Focus trigger before unmounting menu items so AddDevicePanel's
    // prevFocus restore lands on the account button (not document.body).
    triggerRef.current?.focus();
    setOpen(false);
    onAddDevice?.();
  }

  async function handleLogout() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const ok = onLogout
        ? await onLogout()
        : await logout({ reason: "manual" });
      if (!ok) {
        setError(LOGOUT_FAILED);
        return;
      }
      setOpen(false);
    } finally {
      setPending(false);
    }
  }

  function onTriggerKeyDown(e: React.KeyboardEvent<HTMLButtonElement>) {
    if (isMenuToggleKey(e.key)) {
      e.preventDefault();
      if (open) close();
      else openMenu();
      return;
    }
    if (e.key === "ArrowDown" && !open) {
      e.preventDefault();
      openMenu();
    }
  }

  function onMenuKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const items = itemRefs.current.filter(Boolean) as HTMLButtonElement[];
    if (items.length === 0) return;
    const current = items.findIndex((el) => el === document.activeElement);
    if (
      e.key === "ArrowDown" ||
      e.key === "ArrowUp" ||
      e.key === "Home" ||
      e.key === "End"
    ) {
      e.preventDefault();
      const next = nextMenuIndex(Math.max(0, current), e.key, items.length);
      items[next]?.focus();
      return;
    }
    if (e.key === "Tab") {
      close();
    }
  }

  const letter =
    initial && initial.trim() ? initial.trim().slice(0, 1).toUpperCase() : null;

  const menuNode = open ? (
    <div
      un-pos="absolute"
      un-right="0"
      un-top="[calc(100%+0.35rem)]"
      un-z="50"
      un-min="w-[9.5rem]"
      un-grid="~"
      un-gap="0.5"
      un-animate="[qjAccountMenuIn_140ms_ease-out]"
    >
      <div
        id={menuId}
        role="menu"
        aria-labelledby={triggerId}
        onKeyDown={onMenuKeyDown}
        un-min="w-[9.5rem]"
        un-bg="np-surface"
        un-border="~ solid np-line"
        un-rounded="np-sm"
        un-shadow="[0_8px_24px_rgb(0_0_0/10%)]"
        un-dark="shadow-[0_10px_28px_rgb(0_0_0/35%)]"
        un-p="1"
        un-grid="~"
        un-gap="0.5"
      >
        <button
          type="button"
          role="menuitem"
          un-appearance="none"
          un-block=""
          un-w="full"
          un-py="2"
          un-px="3"
          un-border="0"
          un-rounded="[6px]"
          un-bg="transparent"
          un-text="[0.875rem] np-ink left"
          un-cursor="pointer"
          un-hover="bg-np-green-soft text-np-green-deep"
          un-focus-visible="bg-np-green-soft text-np-green-deep"
          un-disabled="opacity-60 cursor-not-allowed"
          ref={(el) => {
            itemRefs.current[0] = el;
          }}
          onClick={handleAddDevice}
        >
          {ADD_DEVICE_LABEL}
        </button>
        <div
          className="np-accountMenuSep"
          role="separator"
          un-h="px"
          un-m="1"
          un-bg="np-line"
        />
        <button
          type="button"
          role="menuitem"
          className="np-accountMenuLogout"
          un-appearance="none"
          un-block=""
          un-w="full"
          un-py="2"
          un-px="3"
          un-border="0"
          un-rounded="[6px]"
          un-bg="transparent"
          un-text="[0.875rem] np-danger left"
          un-cursor="pointer"
          un-hover="bg-[color-mix(in_srgb,var(--np-danger)_8%,var(--np-surface))] text-np-danger"
          un-focus-visible="bg-[color-mix(in_srgb,var(--np-danger)_8%,var(--np-surface))] text-np-danger"
          un-dark="hover:bg-[color-mix(in_srgb,var(--np-danger)_16%,var(--np-surface))] focus-visible:bg-[color-mix(in_srgb,var(--np-danger)_16%,var(--np-surface))]"
          un-disabled="opacity-60 cursor-not-allowed"
          ref={(el) => {
            itemRefs.current[1] = el;
          }}
          disabled={pending}
          onClick={() => void handleLogout()}
        >
          {pending ? "登出中…" : LOGOUT_LABEL}
        </button>
      </div>
      {/* Outside role=menu so SRs announce and menu semantics stay valid. */}
      {error ? (
        <p
          role="status"
          aria-live="polite"
          un-m="0"
          un-p="2"
          un-rounded="[6px]"
          un-bg="[color-mix(in_srgb,var(--np-danger)_8%,var(--np-surface))]"
          un-border="~ solid [color-mix(in_srgb,var(--np-danger)_22%,var(--np-line))]"
          un-text="[0.8125rem] np-danger"
          un-leading="[1.35]"
          un-shadow="[0_8px_24px_rgb(0_0_0/10%)]"
        >
          {error}
        </p>
      ) : (
        <p className="np-visuallyHidden" role="status" aria-live="polite" />
      )}
    </div>
  ) : (
    <p className="np-visuallyHidden" role="status" aria-live="polite">
      {error ?? ""}
    </p>
  );

  void disablePortal;

  return (
    <div ref={wrapRef} un-pos="relative" un-flex="none">
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        className="np-accountBtn"
        un-appearance="none"
        un-inline="flex"
        un-items="center"
        un-justify="center"
        un-w="[2.15rem]"
        un-h="[2.15rem]"
        un-p="0"
        un-border={open ? "~ solid np-green" : "~ solid np-line"}
        un-rounded="full"
        un-bg={open ? "np-green-soft" : "np-surface"}
        un-text="np-green-deep"
        un-cursor="pointer"
        un-shadow="np"
        un-transition="colors duration-150"
        un-hover="bg-np-green-soft border-[color-mix(in_srgb,var(--np-green)_35%,var(--np-line))]"
        aria-label={ACCOUNT_MENU_LABEL}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => {
          if (open) close();
          else openMenu();
        }}
        onKeyDown={onTriggerKeyDown}
      >
        {letter ? (
          <span
            className="np-accountInitial"
            aria-hidden="true"
            un-text="[0.8125rem]"
            un-font="[650]"
            un-leading="none"
          >
            {letter}
          </span>
        ) : (
          <UserGlyph />
        )}
      </button>
      {menuNode}
    </div>
  );
}
