import { EmptyBlock } from "../shared/EmptyBlock";
import {
  formatTravelDateTime,
  formatTravelRefTail,
  travelBookingStatusChipClass,
} from "./travelFormat";
import type { TravelTransportData } from "./travelModel";
import { TRAVEL_MODE_LABELS } from "./travelTheme";

export function TravelTransport({ data }: { data: TravelTransportData }) {
  if (data.legs.length === 0) {
    return (
      <EmptyBlock
        title={data.title}
        message={data.empty_text ?? "暂无交通安排"}
      />
    );
  }

  return (
    <article className="u-stack" aria-label="交通">
      {data.title ? <h3 className="u-panel-title">{data.title}</h3> : null}
      <ul un-list="none" un-m="0" un-p="0" un-grid="~" un-gap="3">
        {data.legs.map((leg, i) => {
          const ref = formatTravelRefTail(leg.ref_tail);
          return (
            <li
              key={`${leg.service_number}-${leg.depart_at}-${i}`}
              className="u-card-sm"
            >
              <header
                un-flex="~"
                un-items="start"
                un-justify="between"
                un-gap="2"
              >
                <div>
                  <span
                    un-inline="block"
                    un-mr="2"
                    un-text="[0.75rem] np-muted"
                    un-font="semibold"
                  >
                    {TRAVEL_MODE_LABELS[leg.mode]}
                  </span>
                  <strong un-text="[0.95rem]" un-font="tabular-nums">
                    {leg.service_number}
                  </strong>
                </div>
                <span className={travelBookingStatusChipClass(leg.status)}>
                  {leg.status}
                </span>
              </header>
              <dl un-m="0" un-grid="~" un-gap="2">
                <div
                  un-grid="~ cols-[4rem_minmax(0,1fr)]"
                  un-gap="2"
                  un-items="baseline"
                >
                  <dt un-m="0" un-text="[0.8125rem] np-muted">出发</dt>
                  <dd un-m="0" un-text="[0.9375rem]">
                    {formatTravelDateTime(leg.depart_at, leg.depart_tz)}
                    {leg.from_terminal ? ` · ${leg.from_terminal}` : ""}
                  </dd>
                </div>
                <div
                  un-grid="~ cols-[4rem_minmax(0,1fr)]"
                  un-gap="2"
                  un-items="baseline"
                >
                  <dt un-m="0" un-text="[0.8125rem] np-muted">到达</dt>
                  <dd un-m="0" un-text="[0.9375rem]">
                    {formatTravelDateTime(leg.arrive_at, leg.arrive_tz)}
                    {leg.to_terminal ? ` · ${leg.to_terminal}` : ""}
                  </dd>
                </div>
                {ref ? (
                  <div
                    un-grid="~ cols-[4rem_minmax(0,1fr)]"
                    un-gap="2"
                    un-items="baseline"
                  >
                    <dt un-m="0" un-text="[0.8125rem] np-muted">订票尾号</dt>
                    <dd un-m="0" un-text="[0.9375rem]">
                      <span un-font="mono" un-tracking="[0.04em]">
                        {ref}
                      </span>
                    </dd>
                  </div>
                ) : null}
                {leg.check_in ? (
                  <div
                    un-grid="~ cols-[4rem_minmax(0,1fr)]"
                    un-gap="2"
                    un-items="baseline"
                  >
                    <dt un-m="0" un-text="[0.8125rem] np-muted">值机</dt>
                    <dd un-m="0" un-text="[0.9375rem]">{leg.check_in}</dd>
                  </div>
                ) : null}
                {leg.baggage ? (
                  <div
                    un-grid="~ cols-[4rem_minmax(0,1fr)]"
                    un-gap="2"
                    un-items="baseline"
                  >
                    <dt un-m="0" un-text="[0.8125rem] np-muted">行李</dt>
                    <dd un-m="0" un-text="[0.9375rem]">{leg.baggage}</dd>
                  </div>
                ) : null}
              </dl>
              {leg.note ? <p className="u-note">{leg.note}</p> : null}
            </li>
          );
        })}
      </ul>
    </article>
  );
}
