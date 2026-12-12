import { EmptyBlock } from "../shared/EmptyBlock";
import { formatTravelMoney } from "./travelFormat";
import type {
  TravelCandidateItem,
  TravelCandidatesData,
} from "./travelModel";

/**
 * 候选比价：`source` / `notes` 一律纯文本节点，不做链接或 HTML。
 */
export function TravelCandidates({ data }: { data: TravelCandidatesData }) {
  const empty = data.flights.length === 0 && data.hotels.length === 0;
  if (empty) {
    return (
      <EmptyBlock
        title={data.title}
        message={data.empty_text ?? "暂无候选方案"}
      />
    );
  }

  return (
    <article className="u-stack" aria-label="候选">
      {data.title ? <h3 className="u-panel-title">{data.title}</h3> : null}

      {data.flights.length > 0 ? (
        <CandidateGroup title="航班候选" items={data.flights} />
      ) : null}
      {data.hotels.length > 0 ? (
        <CandidateGroup title="住宿候选" items={data.hotels} />
      ) : null}

      {data.note ? <p className="u-note">{data.note}</p> : null}
    </article>
  );
}

function CandidateGroup({
  title,
  items,
}: {
  title: string;
  items: TravelCandidateItem[];
}) {
  return (
    <section>
      <h4 un-mt="1" un-mb="2" un-text="[0.9rem]" un-font="bold">
        {title}
      </h4>
      <ul un-list="none" un-m="0" un-p="0" un-grid="~" un-gap="3">
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`} className="u-card-sm">
            <header
              un-flex="~"
              un-items="start"
              un-justify="between"
              un-gap="2"
            >
              <strong un-text="[0.95rem]">{item.label}</strong>
              <b un-font="tabular-nums" un-text="[1rem] np-green-deep">
                {formatTravelMoney(item.price, item.currency, 0)}
              </b>
            </header>
            {/* plain text only — never <a> / dangerouslySetInnerHTML */}
            <p className="u-meta">
              来源：<span>{item.source}</span>
            </p>
            {item.notes ? (
              <p className="u-note">
                <span>{item.notes}</span>
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
