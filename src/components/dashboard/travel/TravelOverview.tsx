import {
  formatTravelCountdown,
  formatTravelDate,
  travelBookingStatusChipClass,
  travelCountdownDays,
} from "./travelFormat";
import type { TravelOverviewData } from "./travelModel";
import { EmptyBlock } from "../shared/EmptyBlock";

export function TravelOverview({
  data,
  now,
}: {
  data: TravelOverviewData;
  now?: Date;
}) {
  const empty =
    data.destinations.length === 0 &&
    Boolean(data.empty_text?.trim());
  if (empty) {
    return (
      <EmptyBlock title={data.title} message={data.empty_text} />
    );
  }

  const days = travelCountdownDays(data.start_date, now ?? new Date());
  const countdown = formatTravelCountdown(days);

  return (
    <article className="u-stack" aria-label="行程概览">
      {data.title ? <h3 className="u-panel-title">{data.title}</h3> : null}

      <p
        aria-live="polite"
        un-m="0"
        un-text="[1.15rem] np-green-deep"
        un-font="bold tabular-nums"
      >
        {countdown}
      </p>

      <dl un-m="0" un-grid="~" un-gap="2">
        <div un-grid="~ cols-[4.5rem_minmax(0,1fr)]" un-gap="2" un-items="baseline">
          <dt un-m="0" un-text="[0.8125rem] np-muted">目的地</dt>
          <dd un-m="0" un-text="[0.9375rem]">{data.destinations.join("、")}</dd>
        </div>
        <div un-grid="~ cols-[4.5rem_minmax(0,1fr)]" un-gap="2" un-items="baseline">
          <dt un-m="0" un-text="[0.8125rem] np-muted">日期</dt>
          <dd un-m="0" un-text="[0.9375rem]">
            {formatTravelDate(data.start_date)}
            {" — "}
            {formatTravelDate(data.end_date)}
          </dd>
        </div>
        {data.companions.length > 0 ? (
          <div un-grid="~ cols-[4.5rem_minmax(0,1fr)]" un-gap="2" un-items="baseline">
            <dt un-m="0" un-text="[0.8125rem] np-muted">同行</dt>
            <dd un-m="0" un-text="[0.9375rem]">{data.companions.join("、")}</dd>
          </div>
        ) : null}
      </dl>

      {data.statuses.length > 0 ? (
        <ul
          aria-label="预订状态"
          un-list="none"
          un-m="0"
          un-p="0"
          un-flex="~ wrap"
          un-gap="x-3 y-2"
        >
          {data.statuses.map((s) => (
            <li
              key={`${s.label}-${s.status}`}
              un-inline="flex"
              un-items="center"
              un-gap="2"
            >
              <span un-text="[0.875rem] np-muted">{s.label}</span>
              <span className={travelBookingStatusChipClass(s.status)}>
                {s.status}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {data.note ? <p className="u-note">{data.note}</p> : null}
    </article>
  );
}
