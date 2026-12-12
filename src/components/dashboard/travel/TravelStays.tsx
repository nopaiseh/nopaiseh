import { EmptyBlock } from "../shared/EmptyBlock";
import {
  formatTravelDateTime,
  formatTravelRefTail,
  travelBookingStatusChipClass,
} from "./travelFormat";
import type { TravelStaysData } from "./travelModel";

export function TravelStays({ data }: { data: TravelStaysData }) {
  if (data.stays.length === 0) {
    return (
      <EmptyBlock
        title={data.title}
        message={data.empty_text ?? "暂无住宿安排"}
      />
    );
  }

  return (
    <article className="u-stack" aria-label="住宿">
      {data.title ? <h3 className="u-panel-title">{data.title}</h3> : null}
      <ul un-list="none" un-m="0" un-p="0" un-grid="~" un-gap="3">
        {data.stays.map((stay, i) => {
          const ref = formatTravelRefTail(stay.ref_tail);
          return (
            <li
              key={`${stay.name}-${stay.check_in_at}-${i}`}
              className="u-card-sm"
            >
              <header
                un-flex="~"
                un-items="start"
                un-justify="between"
                un-gap="2"
              >
                <strong un-text="[0.95rem]">{stay.name}</strong>
                {stay.status ? (
                  <span className={travelBookingStatusChipClass(stay.status)}>
                    {stay.status}
                  </span>
                ) : null}
              </header>
              <p un-mt="1" un-mb="2" un-text="[0.875rem] np-muted">
                {stay.address}
              </p>
              <dl un-m="0" un-grid="~" un-gap="2">
                <div
                  un-grid="~ cols-[4rem_minmax(0,1fr)]"
                  un-gap="2"
                  un-items="baseline"
                >
                  <dt un-m="0" un-text="[0.8125rem] np-muted">入住</dt>
                  <dd un-m="0" un-text="[0.9375rem]">
                    {formatTravelDateTime(stay.check_in_at, stay.check_in_tz)}
                  </dd>
                </div>
                <div
                  un-grid="~ cols-[4rem_minmax(0,1fr)]"
                  un-gap="2"
                  un-items="baseline"
                >
                  <dt un-m="0" un-text="[0.8125rem] np-muted">离店</dt>
                  <dd un-m="0" un-text="[0.9375rem]">
                    {formatTravelDateTime(stay.check_out_at, stay.check_out_tz)}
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
                <div
                  un-grid="~ cols-[4rem_minmax(0,1fr)]"
                  un-gap="2"
                  un-items="baseline"
                >
                  <dt un-m="0" un-text="[0.8125rem] np-muted">取消政策</dt>
                  <dd un-m="0" un-text="[0.9375rem]">
                    {stay.free_cancellation
                      ? stay.free_cancellation_until
                        ? `免费取消至 ${formatTravelDateTime(stay.free_cancellation_until, stay.check_in_tz)}`
                        : "可免费取消"
                      : "无免费取消"}
                  </dd>
                </div>
              </dl>
              {stay.note ? <p className="u-note">{stay.note}</p> : null}
            </li>
          );
        })}
      </ul>
    </article>
  );
}
