import { EmptyBlock } from "../shared/EmptyBlock";
import {
  formatTravelMonth,
  travelDocumentStatusChipClass,
} from "./travelFormat";
import type { TravelDocumentsData } from "./travelModel";
import { TRAVEL_DOCUMENT_KIND_LABELS } from "./travelTheme";

export function TravelDocuments({ data }: { data: TravelDocumentsData }) {
  if (data.items.length === 0) {
    return (
      <EmptyBlock
        title={data.title}
        message={data.empty_text ?? "暂无证件记录"}
      />
    );
  }

  return (
    <article className="u-stack" aria-label="证件">
      {data.title ? <h3 className="u-panel-title">{data.title}</h3> : null}
      <ul un-list="none" un-m="0" un-p="0" un-grid="~" un-gap="2">
        {data.items.map((item, i) => {
          const label =
            item.label?.trim() || TRAVEL_DOCUMENT_KIND_LABELS[item.kind];
          return (
            <li
              key={`${item.kind}-${label}-${i}`}
              un-flex="~ col"
              un-items="start"
              un-sm="flex-row items-center justify-between"
              un-gap="3"
              un-p="3"
              un-bg="np-surface"
              un-border="~ solid np-line"
              un-rounded="np-sm"
            >
              <div un-grid="~" un-gap="0.5">
                <strong>{label}</strong>
                <span className="u-muted">
                  {TRAVEL_DOCUMENT_KIND_LABELS[item.kind]}
                  {item.expiry_month
                    ? ` · 到期 ${formatTravelMonth(item.expiry_month)}`
                    : ""}
                </span>
              </div>
              <span className={travelDocumentStatusChipClass(item.status)}>
                {item.status}
              </span>
            </li>
          );
        })}
      </ul>
    </article>
  );
}
