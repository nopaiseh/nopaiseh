import { EmptyBlock } from "../shared/EmptyBlock";
import type { CpfAssumptionsData } from "./cpfModel";

export function CpfAssumptions({ data }: { data: CpfAssumptionsData | null }) {
  if (!data) {
    return <EmptyBlock title="估算说明" message="暂无估算说明" />;
  }

  return (
    <div className="note">
      <h3>估算说明</h3>
      <div
        un-grid="~ cols-1"
        un-sm="grid-cols-[1fr_1.6fr]"
        un-gap="2"
        un-mb="3"
      >
        <div
          un-bg="np-surface"
          un-border="~ solid np-line"
          un-rounded="np-sm"
          un-py="2"
          un-px="3"
        >
          <span un-block="" un-text="[0.75rem] np-muted">
            假设 1 · 每月缴存额（不是余额月增长）
          </span>
          <b un-text="[1rem]">{data.contribLine}</b>
          <span un-inline="" un-text="[0.75rem] np-muted">
            {data.contribDetail}
          </span>
        </div>
        <div
          un-bg="np-surface"
          un-border="~ solid np-line"
          un-rounded="np-sm"
          un-py="2"
          un-px="3"
        >
          <span un-block="" un-text="[0.75rem] np-muted">
            假设 2 · 利率（现行，按月计提、年末入账）
          </span>
          <b un-text="[1rem]">{data.rateLine}</b>
          <span un-block="" un-text="[0.75rem] np-muted">
            {data.rateExtra}
          </span>
        </div>
      </div>
      <ul>
        {data.bullets.map((b) => (
          <li key={b.slice(0, 24)}>{b}</li>
        ))}
      </ul>
      {data.byline ? <span className="by">{data.byline}</span> : null}
    </div>
  );
}
