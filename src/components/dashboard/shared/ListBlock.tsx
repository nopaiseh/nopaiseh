import { EmptyBlock } from "./EmptyBlock";
import type { ListView } from "./types";

export function ListBlock({ view }: { view: ListView }) {
  if (view.emptyText || view.items.length === 0) {
    return (
      <EmptyBlock
        title={view.title}
        message={view.emptyText ?? "暂无数据"}
      />
    );
  }

  return (
    <article className="np-dashBlock">
      {view.title ? <h3 className="np-dashBlockTitle">{view.title}</h3> : null}
      <ul un-m="0" un-mt="2" un-pl="4" un-text="[0.9rem]" un-leading="[1.6]">
        {view.items.map((item, i) => (
          <li key={`${i}-${item.slice(0, 24)}`}>{item}</li>
        ))}
      </ul>
    </article>
  );
}
