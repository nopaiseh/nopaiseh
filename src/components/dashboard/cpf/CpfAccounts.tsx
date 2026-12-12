import type { ReactNode } from "react";
import { EmptyBlock } from "../shared/EmptyBlock";
import type { AccBalances, CpfAccountsData } from "./cpfModel";
import { formatMoney } from "../shared/format";

const LABELS = [
  { key: "OA" as const, title: "普通户口 OA", colorClass: "k-sw-oa" },
  { key: "SA" as const, title: "特别户口 SA", colorClass: "k-sw-sa" },
  { key: "MA" as const, title: "保健储蓄 MA", colorClass: "k-sw-ma" },
];

/** 比上月：正 ▲、负 ▼、零无箭头。 */
export function momChangeLabel(value: number): ReactNode {
  if (!Number.isFinite(value) || value === 0) {
    return <>比上月持平</>;
  }
  if (value > 0) {
    return (
      <>
        比上月 <b>▲ {formatMoney(value)}</b>
      </>
    );
  }
  return (
    <>
      比上月 <b>▼ {formatMoney(Math.abs(value))}</b>
    </>
  );
}

/** 比年初：正 +、负 −、零中性。 */
export function ytdChangeLabel(value: number): ReactNode {
  if (!Number.isFinite(value) || value === 0) {
    return <>比年初持平</>;
  }
  if (value > 0) {
    return <>比年初 +{formatMoney(value)}</>;
  }
  return <>比年初 −{formatMoney(Math.abs(value))}</>;
}

export function CpfAccounts({
  data,
  sampleMode = false,
}: {
  data: CpfAccountsData | null;
  sampleMode?: boolean;
}) {
  if (!data) {
    return (
      <>
        <div className={"k-sec"}>
          <h2>
            户口余额
            {sampleMode ? (
              <span className={"chip chipSample"}>示例数据</span>
            ) : null}
          </h2>
        </div>
        <EmptyBlock message="暂无户口余额" />
      </>
    );
  }

  const { balances, chgM, chgY, asOf } = data;
  const total = balances.OA + balances.SA + balances.MA;
  const totalChgM = chgM.OA + chgM.SA + chgM.MA;

  return (
    <>
      <div className={"k-sec"}>
        <h2>
          户口余额
          {sampleMode ? (
            <span className={"chip chipSample"}>示例数据</span>
          ) : null}
        </h2>
        <span className={"r"}>{asOf}</span>
      </div>
      <div
        un-grid="~ cols-2"
        un-sm720="grid-cols-4"
        un-gap="3"
      >
        {LABELS.map((acc) => (
          <div
            key={acc.key}
            un-flex="~ col"
            un-gap="1"
            un-bg="np-surface"
            un-border="~ solid np-line"
            un-rounded="np-sm"
            un-p="4"
          >
            <div
              un-text="[0.8125rem] np-muted"
              un-flex="~"
              un-justify="between"
              un-gap="2"
              un-items="center"
              un-whitespace="nowrap"
            >
              <span>
                <i className={`k-sw ${acc.colorClass}`} aria-hidden="true" />
                {acc.title}
              </span>
            </div>
            <b
              un-text="[1.3rem]"
              un-sm720="text-[1.5rem]"
              un-font="bold tabular-nums"
              un-leading="[1.15]"
            >
              {formatMoney(balances[acc.key])}
            </b>
            <span className="k-chg">{momChangeLabel(chgM[acc.key])}</span>
            <span className="k-yr">{ytdChangeLabel(chgY[acc.key])}</span>
          </div>
        ))}
        <TotalCard total={total} totalChgM={totalChgM} chgY={chgY} />
      </div>
    </>
  );
}

function TotalCard({
  total,
  totalChgM,
  chgY,
}: {
  total: number;
  totalChgM: number;
  chgY: AccBalances;
}) {
  return (
    <div
      un-flex="~ col"
      un-gap="1"
      un-border="~ solid [color-mix(in_srgb,var(--np-green)_45%,var(--np-line))]"
      un-bg="[linear-gradient(180deg,var(--np-surface)_0%,var(--np-green-soft)_160%)]"
      un-rounded="np-sm"
      un-p="4"
    >
      <div
        un-text="[0.8125rem] np-muted"
        un-flex="~"
        un-justify="between"
        un-gap="2"
        un-items="center"
        un-whitespace="nowrap"
      >
        <span>
          合计{" "}
          <i un-not-italic="" un-text="[0.75rem] np-muted">
            OA+SA+MA
          </i>
        </span>
      </div>
      <b
        un-text="[1.3rem]"
        un-sm720="text-[1.5rem]"
        un-font="bold tabular-nums"
        un-leading="[1.15]"
      >
        {formatMoney(total)}
      </b>
      <span className="k-chg">{momChangeLabel(totalChgM)}</span>
      <span className="k-yr">
        {ytdChangeLabel(chgY.OA + chgY.SA + chgY.MA)}
      </span>
    </div>
  );
}
