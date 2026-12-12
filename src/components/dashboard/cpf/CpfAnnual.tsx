import { EmptyBlock } from "../shared/EmptyBlock";
import type { CpfAnnualData } from "./cpfModel";
import { formatMoney } from "../shared/format";

export function CpfAnnual({
  data,
  sampleMode = false,
}: {
  data: CpfAnnualData | null;
  sampleMode?: boolean;
}) {
  if (!data) {
    return (
      <>
        <div className={"k-sec"}>
          <h2>
            年度
            {sampleMode ? (
              <span className={"chip chipSample"}>示例数据</span>
            ) : null}
          </h2>
        </div>
        <EmptyBlock message="暂无年度数据" />
      </>
    );
  }

  const showRates = data.showRates;

  return (
    <>
      <div className={"k-sec"}>
        <h2>
          年度
          {sampleMode ? (
            <span className={"chip chipSample"}>示例数据</span>
          ) : null}
        </h2>
        <span className={"r"}>每年 1 月利息入账 · 12-31 RSTU 截止</span>
      </div>
      <div un-grid="~ cols-1" un-sm="grid-cols-2" un-gap="3" un-items="stretch">
        <div className={"card"}>
          <h2>{data.yearLabel}</h2>
          <div
            className={"k-tblScroll"}
            tabIndex={0}
            role="region"
            aria-label="年度利息表格"
          >
            <table className={"k-tbl"}>
              <thead>
                <tr>
                  <th className={"l"}>户口</th>
                  {showRates ? <th>当年利率</th> : null}
                  <th>入账利息</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className={"l"}>OA</td>
                  {showRates ? <td>{data.rates.OA}</td> : null}
                  <td>
                    <b>{formatMoney(data.interest.OA)}</b>
                  </td>
                </tr>
                <tr>
                  <td className={"l"}>SA</td>
                  {showRates ? <td>{data.rates.SA}</td> : null}
                  <td>
                    <b>{formatMoney(data.interest.SA)}</b>
                  </td>
                </tr>
                <tr>
                  <td className={"l"}>MA</td>
                  {showRates ? <td>{data.rates.MA}</td> : null}
                  <td>
                    <b>{formatMoney(data.interest.MA)}</b>
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <td className={"l"}>合计</td>
                  {showRates ? <td /> : null}
                  <td>{formatMoney(data.interestTotal)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          {data.note ? <div className={"k-mini"}>{data.note}</div> : null}
        </div>

        <div className="card">
          <div
            un-flex="~ wrap"
            un-justify="between"
            un-gap="2"
            un-items="center"
          >
            <h2 un-m="0">RSTU 自愿填补</h2>
            <div un-inline="flex" un-flex="wrap" un-gap="1" un-items="center">
              {data.rstuPaidLabel ? (
                <span
                  className={
                    data.rstuPaidPositive ? "chip chipOver" : "chip chipNeutral"
                  }
                >
                  {data.rstuPaidLabel}
                </span>
              ) : null}
              {data.rstuDueChip ? (
                <span className="chip chipNeutral">{data.rstuDueChip}</span>
              ) : null}
            </div>
          </div>
          {data.rstuEmpty ? (
            <div
              un-bg="np-bg-soft"
              un-border="~ dashed np-line"
              un-rounded="np-sm"
              un-p="4"
              un-mt="3"
            >
              <b un-block="" un-text="[1rem]" un-mb="1">
                {data.rstuTitle ?? "本年未填补"}
              </b>
              {data.rstuBody ? (
                <p un-m="0" un-text="[0.875rem] np-muted" un-leading="[1.65]">
                  {data.rstuBody}
                </p>
              ) : null}
              {data.rstuExtra ? (
                <p
                  un-m="0"
                  un-mt="[0.35rem]"
                  un-text="[0.875rem] np-muted"
                  un-leading="[1.65]"
                >
                  {data.rstuExtra}
                </p>
              ) : null}
            </div>
          ) : data.rstuBody ? (
            <div
              un-mt="3"
              un-text="[0.875rem] np-muted"
              un-leading="[1.6]"
            >
              {data.rstuTitle && data.rstuTitle !== "本年未填补" ? (
                <b un-block="" un-mb="1" un-text="np-ink">
                  {data.rstuTitle}
                </b>
              ) : null}
              <p un-m="0">{data.rstuBody}</p>
              {data.rstuExtra ? (
                <p un-m="0" un-mt="[0.35rem]">
                  {data.rstuExtra}
                </p>
              ) : null}
            </div>
          ) : (
            <EmptyBlock message="暂无 RSTU 记录" />
          )}
        </div>
      </div>
    </>
  );
}
