import Link from "next/link";
import { MOBILE_BOTTOM, type NavTabId } from "@/lib/ui/labels";

function isBottomOn(id: string, active: NavTabId): boolean {
  if (id === "today") return active === "today";
  if (id === "pending") return active === "pending";
  if (id === "todo") return active === "todo";
  if (id === "waiting") return active === "waiting";
  return false;
}

export function BottomNav({ active }: { active: NavTabId }) {
  return (
    <nav
      aria-label="手机主导航"
      un-pos="fixed"
      un-inset-x="0"
      un-bottom="0"
      un-z="25"
      un-grid="~ cols-4"
      un-bg="np-surface"
      un-border="t solid np-line"
      un-pt="[0.35rem]"
      un-px="2"
      un-pb="[calc(0.35rem+env(safe-area-inset-bottom))]"
      un-nav="hidden"
    >
      {MOBILE_BOTTOM.map((item) => {
        const on = isBottomOn(item.id, active);
        return (
          <Link
            key={item.id}
            href={item.href}
            un-flex="~ col"
            un-items="center"
            un-justify="center"
            un-gap="0.5"
            un-py="2"
            un-px="1"
            un-text={on ? "[0.75rem] np-green" : "[0.75rem] np-muted"}
            un-font={on ? "semibold" : "normal"}
            aria-current={on ? "page" : undefined}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
