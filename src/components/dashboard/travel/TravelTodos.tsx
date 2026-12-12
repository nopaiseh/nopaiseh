import { EmptyBlock } from "../shared/EmptyBlock";
import { formatTravelDate } from "./travelFormat";
import type { TravelTodosData } from "./travelModel";
import { TRAVEL_TODO_KIND_LABELS } from "./travelTheme";

export function TravelTodos({ data }: { data: TravelTodosData }) {
  if (data.items.length === 0) {
    return (
      <EmptyBlock
        title={data.title}
        message={data.empty_text ?? "暂无待办"}
      />
    );
  }

  return (
    <article className="u-stack" aria-label="待办">
      {data.title ? <h3 className="u-panel-title">{data.title}</h3> : null}
      <ul un-list="none" un-m="0" un-p="0" un-grid="~" un-gap="2">
        {data.items.map((item, i) => (
          <li
            key={`${item.title}-${i}`}
            data-state={item.done ? "done" : undefined}
            un-grid="~ cols-[1.25rem_minmax(0,1fr)]"
            un-gap="2"
            un-items="start"
            un-p="3"
            un-bg="np-surface"
            un-border="~ solid np-line"
            un-rounded="np-sm"
          >
            <span
              un-text="np-green-deep"
              un-font="bold"
              un-leading="[1.4]"
              aria-label={item.done ? "已完成" : "未完成"}
            >
              {item.done ? "✓" : "○"}
            </span>
            <div>
              <div
                un-flex="~"
                un-items="start"
                un-justify="between"
                un-gap="2"
              >
                <strong
                  un-text={item.done ? "[0.95rem] np-muted" : "[0.95rem]"}
                  un-line-through={item.done ? "" : undefined}
                >
                  {item.title}
                </strong>
                <span className="chip chipNeutral">
                  {TRAVEL_TODO_KIND_LABELS[item.kind]}
                </span>
              </div>
              {item.due ? (
                <p className="u-meta">截止 {formatTravelDate(item.due)}</p>
              ) : null}
              {item.note ? <p className="u-note">{item.note}</p> : null}
            </div>
          </li>
        ))}
      </ul>
    </article>
  );
}
