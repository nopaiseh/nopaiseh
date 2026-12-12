import type { Counts } from "@/lib/read";
import { formatHeaderDateParts } from "@/lib/ui/format";
import type { NavTabId } from "@/lib/ui/labels";
import { BottomNav } from "./BottomNav";
import { TopNav } from "./TopNav";

export function AppShell({
  active,
  counts,
  siteName,
  children,
}: {
  active: NavTabId;
  counts: Counts | null;
  siteName: string;
  children: React.ReactNode;
}) {
  const headerDate = formatHeaderDateParts();
  return (
    <div
      className="np-app"
      un-min="h-dvh"
      un-flex="~ col"
      un-bg="np-bg"
      un-text="np-ink"
    >
      <TopNav
        active={active}
        counts={counts}
        siteName={siteName}
        headerDate={headerDate}
      />
      <main
        className="np-wrap"
        un-flex="1"
        un-w="full"
        un-max="w-[1120px]"
        un-mx="auto"
        un-pt="5"
        un-px="[var(--np-gutter)]"
        un-pb="22"
        un-nav="pb-12"
      >
        {children}
      </main>
      <BottomNav active={active} />
    </div>
  );
}
