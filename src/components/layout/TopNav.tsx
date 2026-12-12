"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { NopaisehWordmarkSimple } from "@/components/brand";
import type { Counts } from "@/lib/read";
import {
  formatHeaderDateParts,
  type HeaderDateParts,
} from "@/lib/ui/format";
import { NAV_TABS, type NavTabId } from "@/lib/ui/labels";
import { AccountMenu, nextMenuIndex } from "./AccountMenu";
import { AddDevicePanel } from "../auth/AddDevicePanel";

const PRIMARY_MOBILE = new Set(["today", "pending", "todo", "waiting"]);

function countFor(id: NavTabId, counts: Counts | null): number | null {
  if (!counts) return null;
  switch (id) {
    case "pending":
      return counts.approval;
    case "todo":
      return counts.todo;
    case "waiting":
      return counts.waiting;
    case "held":
      return counts.held;
    default:
      return null;
  }
}

export function TopNav({
  active,
  counts,
  siteName,
  headerDate: headerDateProp,
}: {
  active: NavTabId;
  counts: Counts | null;
  siteName: string;
  headerDate?: HeaderDateParts;
}) {
  const [open, setOpen] = useState(false);
  const [addDeviceOpen, setAddDeviceOpen] = useState(false);
  const [addDeviceKey, setAddDeviceKey] = useState(0);
  const menuId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const moreBtnRef = useRef<HTMLButtonElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const secondaryActive = !PRIMARY_MOBILE.has(active);
  const headerDate = headerDateProp ?? formatHeaderDateParts();

  useEffect(() => {
    if (!open) return;
    const firstItem = moreMenuRef.current?.querySelector<HTMLElement>(
      '[role="menuitem"]',
    );
    queueMicrotask(() => firstItem?.focus());
    function onDoc(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        queueMicrotask(() => moreBtnRef.current?.focus());
      }
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function onMoreMenuKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const items = Array.from(
      moreMenuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ??
        [],
    );
    if (items.length === 0) return;
    if (
      e.key === "ArrowDown" ||
      e.key === "ArrowUp" ||
      e.key === "Home" ||
      e.key === "End"
    ) {
      e.preventDefault();
      const current = items.findIndex((el) => el === document.activeElement);
      const next = nextMenuIndex(Math.max(0, current), e.key, items.length);
      items[next]?.focus();
    }
  }

  function openAddDevice() {
    setOpen(false);
    setAddDeviceKey((k) => k + 1);
    setAddDeviceOpen(true);
  }

  return (
    <header
      className="np-top"
      un-pos="sticky"
      un-top="0"
      un-z="20"
      un-bg="[color-mix(in_srgb,var(--np-bg)_92%,var(--np-surface))]"
      un-backdrop="blur-[8px]"
      un-border="b solid np-line"
    >
      <div
        un-flex="~"
        un-items="center"
        un-justify="between"
        un-gap="2"
        un-sm="gap-4"
        un-pt="4"
        un-px="[var(--np-gutter)]"
        un-pb="1"
        un-max="w-[1120px]"
        un-mx="auto"
        un-w="full"
        un-min="w-0"
        un-box="border"
      >
        <Link
          href="/"
          className="np-brand"
          aria-label="nopaiseh"
          un-inline="flex"
          un-items="center"
          un-flex="none"
          un-min="w-0"
          un-text="np-green-deep"
          un-leading="none"
        >
          <NopaisehWordmarkSimple
            className="np-wordmarkSimple"
            title="nopaiseh"
            un-block=""
            un-h="6"
            un-sm="h-7"
            un-w="auto"
            un-max="w-full"
            un-text="np-green-deep"
            un-shrink="0"
          />
          <span className="np-visuallyHidden">{siteName || "nopaiseh"}</span>
        </Link>
        <div
          className="np-brandTrailing"
          un-flex="~ auto"
          un-items="center"
          un-justify="end"
          un-gap="2"
          un-min="w-0"
        >
          <div
            un-text="[0.8125rem] np-muted right"
            un-whitespace="nowrap"
            un-min="w-0"
            un-flex="auto"
            un-overflow="hidden"
            un-truncate=""
            aria-label={`${headerDate.date} ${headerDate.weekday} · ${headerDate.location}`}
          >
            <span className="np-metaDate">{headerDate.date}</span>
            <span className="np-metaRest" un-hidden="" un-xs="inline">
              {" "}
              {headerDate.weekday} · {headerDate.location}
            </span>
          </div>
          <AccountMenu onAddDevice={openAddDevice} />
        </div>
      </div>
      <nav className="np-tabs" aria-label="栏目">
        {NAV_TABS.map((tab) => {
          const n = countFor(tab.id, counts);
          const on = tab.id === active;
          const mobileHidden = !PRIMARY_MOBILE.has(tab.id);
          return (
            <Link
              key={tab.id}
              href={tab.href}
              className={["np-tab", on ? "np-tabOn" : ""]
                .filter(Boolean)
                .join(" ")}
              un-hidden={mobileHidden ? "" : undefined}
              un-nav={mobileHidden ? "inline-flex" : undefined}
              un-opacity={!tab.primary ? "92" : undefined}
              aria-current={on ? "page" : undefined}
            >
              {tab.label}
              {n != null && n > 0 ? (
                <span un-ml="1" un-font="tabular-nums">
                  {n}
                </span>
              ) : null}
            </Link>
          );
        })}
        <div
          ref={wrapRef}
          un-pos="relative"
          un-flex="none"
          un-nav="hidden"
        >
          <button
            ref={moreBtnRef}
            type="button"
            un-appearance="none"
            un-bg="transparent"
            un-border="0 b-2 solid"
            un-py="3"
            un-px="[var(--np-tab-pad-x)]"
            un-text={
              secondaryActive ? "[0.9375rem] np-ink" : "[0.9375rem] np-muted"
            }
            un-font={secondaryActive ? "semibold" : "normal"}
            un-border-b={secondaryActive ? "np-green" : "transparent"}
            un-cursor="pointer"
            aria-haspopup="menu"
            aria-expanded={open}
            aria-controls={open ? menuId : undefined}
            onClick={() => setOpen((v) => !v)}
          >
            更多
          </button>
          {open ? (
            <div
              ref={moreMenuRef}
              id={menuId}
              role="menu"
              onKeyDown={onMoreMenuKeyDown}
              un-pos="absolute"
              un-right="0"
              un-top="[calc(100%+0.35rem)]"
              un-min="w-40"
              un-bg="np-surface"
              un-border="~ solid np-line"
              un-rounded="np-sm"
              un-shadow="np"
              un-p="1"
              un-grid="~"
              un-gap="0.5"
              un-z="30"
            >
              {NAV_TABS.filter((t) => !PRIMARY_MOBILE.has(t.id)).map((tab) => {
                const n = countFor(tab.id, counts);
                const on = tab.id === active;
                return (
                  <Link
                    key={tab.id}
                    href={tab.href}
                    role="menuitem"
                    un-appearance="none"
                    un-block=""
                    un-w="full"
                    un-py="2"
                    un-px="3"
                    un-border="0"
                    un-rounded="[6px]"
                    un-bg={on ? "np-green-soft" : "transparent"}
                    un-text={
                      on
                        ? "[0.875rem] np-green-deep left"
                        : "[0.875rem] np-ink left"
                    }
                    un-hover="bg-np-green-soft text-np-green-deep"
                    un-cursor="pointer"
                    onClick={() => setOpen(false)}
                  >
                    {tab.label}
                    {n != null && n > 0 ? ` ${n}` : ""}
                  </Link>
                );
              })}
            </div>
          ) : null}
        </div>
      </nav>
      <AddDevicePanel
        key={addDeviceKey}
        open={addDeviceOpen}
        onClose={() => setAddDeviceOpen(false)}
      />
    </header>
  );
}
