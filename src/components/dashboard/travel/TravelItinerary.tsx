import { EmptyBlock } from "../shared/EmptyBlock";
import {
  formatTravelDate,
  formatTravelTimeOnly,
  formatTravelTzAbbr,
} from "./travelFormat";
import type { TravelItineraryData } from "./travelModel";
import { TRAVEL_ITINERARY_KIND_LABELS } from "./travelTheme";

export function TravelItinerary({ data }: { data: TravelItineraryData }) {
  if (data.days.length === 0) {
    return (
      <EmptyBlock
        title={data.title}
        message={data.empty_text ?? "暂无每日行程"}
      />
    );
  }

  return (
    <article className="u-stack" aria-label="每日行程">
      {data.title ? <h3 className="u-panel-title">{data.title}</h3> : null}
      <div un-grid="~" un-gap="4">
        {data.days.map((day, dayIdx) => (
          <section
            key={day.date}
            aria-labelledby={`travel-day-${day.date}`}
          >
            <h4
              id={`travel-day-${day.date}`}
              un-m="0"
              un-mb="2"
              un-text="[0.95rem]"
              un-font="bold"
            >
              第 {dayIdx + 1} 天 · {formatTravelDate(day.date)}
            </h4>
            {day.items.length === 0 ? (
              <p className="u-muted" un-m="0">
                本日暂无安排
              </p>
            ) : (
              <ol
                className="k-travelTimeline"
                un-list="none"
                un-m="0"
                un-p="0"
                un-grid="~"
                un-gap="0"
              >
                {day.items.map((item, i) => {
                  const hasTime = Boolean(item.at && item.tz);
                  return (
                    <li
                      key={`${day.date}-${item.title}-${i}`}
                      className="k-travelTimelineItem"
                      un-grid="~ cols-[3.1rem_0.9rem_minmax(0,1fr)]"
                      un-sm="grid-cols-[3.6rem_1.1rem_minmax(0,1fr)]"
                      un-gap="x-2 y-1"
                      un-items="stretch"
                      un-min="h-14"
                    >
                      <div
                        aria-hidden={!hasTime}
                        un-flex="~ col"
                        un-items="end"
                        un-pt="1"
                        un-font="tabular-nums"
                      >
                        {hasTime ? (
                          <>
                            <span un-text="[0.875rem] np-ink" un-font="bold">
                              {formatTravelTimeOnly(item.at!, item.tz!)}
                            </span>
                            <span un-text="[0.7rem] np-muted">
                              {formatTravelTzAbbr(item.at!, item.tz!)}
                            </span>
                          </>
                        ) : (
                          <span un-text="[0.75rem] np-muted">全日</span>
                        )}
                      </div>
                      <div
                        className="k-travelTimelineRail"
                        aria-hidden="true"
                        un-pos="relative"
                        un-flex="~"
                        un-justify="center"
                      >
                        <span
                          un-pos="relative"
                          un-z="1"
                          un-w="[0.65rem]"
                          un-h="[0.65rem]"
                          un-mt="2"
                          un-rounded="full"
                          un-bg="np-green"
                          un-border="2 solid np-surface"
                          un-shadow="[0_0_0_1px_color-mix(in_srgb,var(--np-green)_40%,var(--np-line))]"
                        />
                      </div>
                      <div className="u-card-sm" un-mb="2">
                        <div
                          un-flex="~"
                          un-items="start"
                          un-justify="between"
                          un-gap="2"
                        >
                          <strong un-text="[0.95rem]">{item.title}</strong>
                          <span className="chip chipNeutral">
                            {TRAVEL_ITINERARY_KIND_LABELS[item.kind]}
                          </span>
                        </div>
                        {item.transit_note ? (
                          <p className="u-meta">
                            交通：{item.transit_note}
                          </p>
                        ) : null}
                        {item.note ? (
                          <p className="u-note">{item.note}</p>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        ))}
      </div>
    </article>
  );
}
