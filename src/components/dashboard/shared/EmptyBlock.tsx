import { BLOCK_EMPTY_DEFAULT } from "./labels";

export function EmptyBlock({
  title,
  message,
}: {
  title?: string;
  message?: string;
}) {
  return (
    <div
      className="np-dashBlock"
      un-border="dashed"
      un-bg="[color-mix(in_srgb,var(--np-bg-soft)_70%,var(--np-surface))]"
      role="status"
    >
      {title ? <h3 className="np-dashBlockTitle">{title}</h3> : null}
      <p un-m="0" un-mt="2" un-text="[0.875rem] np-muted">
        {message?.trim() || BLOCK_EMPTY_DEFAULT}
      </p>
    </div>
  );
}

export function MissingYearStripe({ years }: { years: string[] }) {
  if (years.length === 0) return null;
  return (
    <ul className={"np-dashMissingYears"} aria-label="缺结算单的年份">
      {years.map((y) => (
        <li key={y} className={"np-dashMissingYear"}>
          <span className={"np-dashMissingStripe"} aria-hidden="true" />
          <span>
            {y} · 该年暂无结算单
          </span>
        </li>
      ))}
    </ul>
  );
}
