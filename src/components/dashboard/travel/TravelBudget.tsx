import { EmptyBlock } from "../shared/EmptyBlock";
import { formatTravelMoney } from "./travelFormat";
import type { TravelBudgetData } from "./travelModel";

export function TravelBudget({ data }: { data: TravelBudgetData }) {
  if (data.empty_text && data.estimate === undefined) {
    return <EmptyBlock title={data.title} message={data.empty_text} />;
  }

  return (
    <article className="u-stack" aria-label="预算">
      {data.title ? <h3 className="u-panel-title">{data.title}</h3> : null}
      <dl
        un-m="0"
        un-grid="~ cols-1"
        un-sm="grid-cols-2"
        un-nav="grid-cols-3"
        un-gap="3"
      >
        <div
          un-bg="np-surface"
          un-border="~ solid np-line"
          un-rounded="np-sm"
          un-p="3"
          un-sm="col-span-full"
          un-nav="col-auto"
        >
          <dt un-m="0" un-mb="1" un-text="[0.75rem] np-muted">预估</dt>
          <dd un-m="0" un-text="[1.25rem]" un-font="bold tabular-nums">
            {formatTravelMoney(data.estimate, data.currency, 0)}
          </dd>
        </div>
        {data.actual !== undefined ? (
          <div
            un-bg="np-surface"
            un-border="~ solid np-line"
            un-rounded="np-sm"
            un-p="3"
          >
            <dt un-m="0" un-mb="1" un-text="[0.75rem] np-muted">已花</dt>
            <dd un-m="0" un-text="[1.25rem]" un-font="bold tabular-nums">
              {formatTravelMoney(data.actual, data.currency, 0)}
            </dd>
          </div>
        ) : null}
        {data.per_person !== undefined ? (
          <div
            un-bg="np-surface"
            un-border="~ solid np-line"
            un-rounded="np-sm"
            un-p="3"
          >
            <dt un-m="0" un-mb="1" un-text="[0.75rem] np-muted">人均</dt>
            <dd un-m="0" un-text="[1.25rem]" un-font="bold tabular-nums">
              {formatTravelMoney(data.per_person, data.currency, 0)}
            </dd>
          </div>
        ) : null}
      </dl>
      {data.note ? <p className="u-note">{data.note}</p> : null}
    </article>
  );
}
