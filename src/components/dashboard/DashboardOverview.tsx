import Link from "next/link";
import type { DashboardSectionPublic } from "@/lib/dashboard/types";
import {
  OVERVIEW_EMPTY_HINT,
  OVERVIEW_EMPTY_TITLE,
  OVERVIEW_PAGE_TITLE,
  buildBoardCards,
  type AgentDisplay,
} from "./shared/boardSummary";

export function DashboardOverview({
  sections,
  agents = [],
  now,
}: {
  sections: DashboardSectionPublic[];
  agents?: AgentDisplay[];
  now?: Date;
}) {
  const cards = buildBoardCards(sections, now ?? new Date(), agents);

  return (
    <div un-flex="~ col" un-gap="1">
      <header className="np-pageTitleRow">
        <h1>{OVERVIEW_PAGE_TITLE}</h1>
      </header>

      {cards.length === 0 ? (
        <div className="np-dashPageEmpty" role="status">
          <p>
            <strong>{OVERVIEW_EMPTY_TITLE}</strong>
          </p>
          <p un-mt="[0.55rem]" un-text="[0.875rem]">
            {OVERVIEW_EMPTY_HINT}
          </p>
        </div>
      ) : (
        <ul
          className="np-boardGrid"
          un-list="none"
          un-m="0"
          un-p="0"
          un-grid="~ cols-1"
          un-sm="grid-cols-2"
          un-nav="grid-cols-3"
          un-gap="3"
        >
          {cards.map((card) => (
            <li key={card.category} un-m="0" un-min="w-0">
              <Link
                href={card.href}
                className="np-boardCard"
                data-ag={card.owner?.ag || undefined}
              >
                <span className="np-boardCardAccent" aria-hidden="true" />
                <div
                  un-flex="~"
                  un-items="start"
                  un-justify="between"
                  un-gap="2"
                >
                  <h2
                    un-m="0"
                    un-font="display bold"
                    un-text="[1.125rem] np-ink"
                    un-tracking="[0.02em]"
                  >
                    {card.name}
                  </h2>
                  {card.owner ? (
                    <span
                      un-inline="flex"
                      un-items="center"
                      un-gap="1"
                      un-shrink="0"
                      title={card.owner.name}
                    >
                      <span className="np-boardCardSeal" aria-hidden="true">
                        {card.owner.seal}
                      </span>
                      <span className="np-sr-only">{card.owner.name}</span>
                      {card.owner.extraCount > 0 ? (
                        <span
                          un-text="[0.75rem] np-muted"
                          un-font="tabular-nums"
                        >
                          +{card.owner.extraCount}
                        </span>
                      ) : null}
                    </span>
                  ) : null}
                </div>
                <p
                  un-m="0"
                  un-flex="1"
                  un-text="[0.875rem] np-muted"
                  un-leading="[1.55]"
                  un-line-clamp="2"
                >
                  {card.summary}
                </p>
                {card.updatedLabel && card.summary !== card.updatedLabel ? (
                  <p
                    un-m="0"
                    un-mt="1"
                    un-text="[0.8125rem] np-muted"
                    un-font="tabular-nums"
                  >
                    <time
                      dateTime={card.updatedIso}
                      title={card.updatedAbsolute}
                    >
                      {card.updatedLabel}
                    </time>
                    <span className="np-sr-only">
                      {card.updatedAbsolute}
                    </span>
                  </p>
                ) : card.updatedLabel ? (
                  <p className="np-sr-only">
                    <time dateTime={card.updatedIso}>
                      {card.updatedAbsolute || card.updatedLabel}
                    </time>
                  </p>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
