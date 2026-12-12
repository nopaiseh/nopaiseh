import { connection } from "next/server";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { DecisionPanel } from "@/components/items/DecisionPanel";
import { EventTimeline } from "@/components/items/EventTimeline";
import { SourceLink } from "@/components/items/SourceLink";
import {
  ProjectChip,
  ReadChip,
  StatusChip,
  WarnChip,
} from "@/components/items/StatusChip";
import { isValidUuid, loadAgents, loadItemDetail } from "@/lib/read";
import { formatDueDate, formatShortDate } from "@/lib/ui/format";
import { INVALIDATED_APPROVAL_LABEL } from "@/lib/ui/labels";
import { loadShellData, withUiReadGuard } from "@/lib/ui/page-helpers";

export const instant = false;

type PageProps = { params: Promise<{ id: string }> };

export default async function ItemDetailPage({ params }: PageProps) {
  await connection();
  const { id } = await params;
  if (!isValidUuid(id)) {
    notFound();
  }

  return withUiReadGuard(async () => {
    const [{ siteName, counts }, detail, agents] = await Promise.all([
      loadShellData(),
      loadItemDetail(id),
      loadAgents(),
    ]);
    if (!detail) notFound();

    const { item, events } = detail;
    const agentNameById = new Map(agents.map((a) => [a.id, a.name]));
    const optionLabelByKey = new Map(
      (item.options ?? []).map((o) => [o.key, o.label]),
    );

    const activeTab =
      item.kind === "approval"
        ? "pending"
        : item.kind === "todo"
          ? "todo"
          : item.kind === "waiting"
            ? "waiting"
            : "today";

    return (
      <AppShell active={activeTab} counts={counts} siteName={siteName}>
        <article un-max="w-[720px]">
          <div un-flex="~ wrap" un-gap="2" un-mb="3">
            <StatusChip status={item.status} />
            <ProjectChip project={item.project} />
            {item.result_read != null ? (
              <ReadChip read={item.result_read} />
            ) : null}
            {item.invalidated_approval ? (
              <WarnChip>{INVALIDATED_APPROVAL_LABEL}</WarnChip>
            ) : null}
          </div>

          <h1 un-m="0" un-text="[1.45rem]" un-font="bold" un-leading="[1.35]">
            {item.title}
          </h1>

          <div
            un-flex="~ wrap"
            un-gap="x-4 y-2"
            un-mt="3"
            un-mb="4"
            un-text="[0.875rem] np-muted"
          >
            <span>
              <span un-mr="1" un-text="np-muted">
                负责
              </span>
              {item.agent_name}
            </span>
            {item.due_at ? (
              <span>
                <span un-mr="1" un-text="np-muted">
                  截止
                </span>
                {formatDueDate(item.due_at)}
              </span>
            ) : null}
            {item.source_url ? (
              <span>
                <span un-mr="1" un-text="np-muted">
                  来源
                </span>
                <SourceLink
                  url={item.source_url}
                  className="text-np-green underline underline-offset-2"
                />
              </span>
            ) : null}
            <span>
              <span un-mr="1" un-text="np-muted">
                最近活动
              </span>
              {formatShortDate(item.last_activity_at)}
            </span>
          </div>

          {item.body ? (
            <div
              un-m="0"
              un-mb="4"
              un-text="[0.975rem] np-ink"
              un-leading="[1.7]"
            >
              {item.body}
            </div>
          ) : null}

          <DecisionPanel item={item} />

          <EventTimeline
            events={events}
            agentNameById={agentNameById}
            optionLabelByKey={optionLabelByKey}
          />
        </article>
      </AppShell>
    );
  });
}
