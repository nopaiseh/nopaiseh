import Link from "next/link";
import type { ItemWithMeta } from "@/lib/read";
import { formatDueDate, formatShortDate, sourceLinkLabel } from "@/lib/ui/format";
import { INVALIDATED_APPROVAL_LABEL } from "@/lib/ui/labels";
import { ProjectChip, ReadChip, StatusChip, WarnChip } from "./StatusChip";

export function ItemList({
  items,
  emptyText = "暂无事项",
}: {
  items: ItemWithMeta[];
  emptyText?: string;
}) {
  if (items.length === 0) {
    return (
      <div
        un-mt="4"
        un-bg="np-list-bg"
        un-rounded="np"
        un-border="~ solid [color-mix(in_srgb,var(--np-green)_12%,var(--np-line))]"
        un-overflow="hidden"
      >
        <p className="np-empty">{emptyText}</p>
      </div>
    );
  }

  return (
    <ul
      un-list="none"
      un-p="0"
      un-mt="4"
      un-bg="np-list-bg"
      un-rounded="np"
      un-border="~ solid [color-mix(in_srgb,var(--np-green)_12%,var(--np-line))]"
      un-overflow="hidden"
    >
      {items.map((item) => (
        <li
          key={item.id}
          un-border="b solid [color-mix(in_srgb,var(--np-green)_10%,var(--np-line))]"
          un-last="border-b-0"
        >
          <Link
            href={`/items/${item.id}`}
            un-block=""
            un-w="full"
            un-text="left inherit"
            un-appearance="none"
            un-bg="transparent"
            un-p="4"
            un-cursor="pointer"
            un-hover="bg-[color-mix(in_srgb,var(--np-surface)_55%,transparent)]"
          >
            <div un-flex="~ wrap" un-items="center" un-gap="2">
              <StatusChip status={item.status} />
              <ProjectChip project={item.project} />
              {item.result_read != null ? (
                <ReadChip read={item.result_read} />
              ) : null}
              <span un-font="bold" un-text="[0.975rem]" un-leading="[1.4]">
                {item.title}
              </span>
            </div>
            {item.invalidated_approval ? (
              <WarnChip>{INVALIDATED_APPROVAL_LABEL}</WarnChip>
            ) : null}
            <div
              un-flex="~ wrap"
              un-gap="x-4 y-2"
              un-mt="2"
              un-text="[0.8125rem] np-muted"
            >
              <span>
                <b un-font="semibold" un-text="np-ink">
                  {item.agent_name}
                </b>
              </span>
              {item.due_at ? <span>截止 {formatDueDate(item.due_at)}</span> : null}
              {item.source_url ? (
                <span>来源 {sourceLinkLabel(item.source_url)}</span>
              ) : null}
              <span>{formatShortDate(item.last_activity_at)}</span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
