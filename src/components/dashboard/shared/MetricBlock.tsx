import { EmptyBlock } from "./EmptyBlock";
import { formatDelta, formatMoney, formatYtd } from "./format";
import type { MetricView } from "./types";

export function MetricBlock({ view }: { view: MetricView }) {
  if (view.emptyText) {
    return <EmptyBlock title={view.title} message={view.emptyText} />;
  }

  const unit = view.unit ?? "S$";
  const delta =
    view.deltaMom !== undefined
      ? view.deltaLabel?.trim() || formatDelta(view.deltaMom, unit)
      : null;
  const ytd =
    view.ytd !== undefined
      ? formatYtd(view.ytd, unit, view.ytdLabel)
      : null;

  return (
    <article className="np-dashBlock">
      <h3 className="np-dashBlockTitle">{view.title}</h3>
      {view.label ? (
        <p un-m="0" un-mt="1" un-text="[0.75rem] np-muted">
          {view.label}
        </p>
      ) : null}
      <p un-m="0" un-mt="2" un-text="[1.65rem]" un-font="bold tabular-nums">
        {formatMoney(view.value, unit)}
      </p>
      {delta ? (
        <p un-m="0" un-mt="2" un-text="[0.8125rem] np-green" un-font="semibold">
          {delta}
        </p>
      ) : null}
      {ytd ? (
        <p un-m="0" un-mt="1" un-text="[0.8125rem] np-muted">
          {ytd}
        </p>
      ) : null}
    </article>
  );
}
