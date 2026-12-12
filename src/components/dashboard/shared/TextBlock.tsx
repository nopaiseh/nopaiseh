import { EmptyBlock, MissingYearStripe } from "./EmptyBlock";
import type { TextView } from "./types";

export function TextBlock({ view }: { view: TextView }) {
  if (view.emptyText || !view.text.trim()) {
    return (
      <>
        <EmptyBlock
          title={view.title}
          message={view.emptyText ?? "暂无数据"}
        />
        <MissingYearStripe years={view.missingYears} />
      </>
    );
  }

  return (
    <article className="np-dashBlock">
      {view.title ? <h3 className="np-dashBlockTitle">{view.title}</h3> : null}
      <p un-m="0" un-mt="2" un-text="[0.9rem]" un-leading="[1.65]">
        {view.text}
      </p>
      <MissingYearStripe years={view.missingYears} />
    </article>
  );
}
