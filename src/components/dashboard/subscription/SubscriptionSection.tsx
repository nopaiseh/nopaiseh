"use client";

import { useState } from "react";
import { EmptyBlock } from "../shared/EmptyBlock";
import {
  formatSubAmountWithSgdNote,
  formatSubDeltaMom,
  formatSubPct,
  formatSubSgd,
  subBarFillClass,
  subCompareTone,
} from "./subscriptionFormat";
import type { SubscriptionViewModel } from "./subscriptionModel";
import {
  SUB_CATEGORY_LABELS,
  SUB_CYCLE_LABELS,
  SUB_FLAG_LABELS,
  SUB_PAY_LABELS,
  SUB_REVIEW_REASON_LABELS,
  type SubAllSortKey,
} from "./subscriptionTheme";

/**
 * 订阅看板方案 A：单页纵览（结论 → 合计 → 续费/分布 → 明细/支付/复核/待办 → 假设）。
 * 金额只来自传入的 model；禁止 import 示例数据。
 */
export function SubscriptionSection({
  model,
  sampleMode = false,
}: {
  model: SubscriptionViewModel;
  sampleMode?: boolean;
}) {
  return (
    <div className={"k-sub"}>
      {sampleMode ? (
        <div className={"banner"} role="note">
          <b>示意数据 FAKE</b>
          此页所有数字、日期均为设计稿占位，不是真实数据。
        </div>
      ) : null}

      <ConclusionBlock model={model} sampleMode={sampleMode} />
      <TotalsRow model={model} />
      <Next30Block model={model} sampleMode={sampleMode} />
      <ByCategoryBlock model={model} sampleMode={sampleMode} />
      <AllTableBlock model={model} sampleMode={sampleMode} />
      <ByCardBlock model={model} sampleMode={sampleMode} />
      <ReviewBlock model={model} sampleMode={sampleMode} />
      <TodosBlock model={model} sampleMode={sampleMode} />
      <AssumptionsBlock model={model} />
    </div>
  );
}

function SampleChip({ on }: { on: boolean }) {
  if (!on) return null;
  return <span className={"chip chipSample"}>示意数据</span>;
}

function ConclusionBlock({
  model,
  sampleMode,
}: {
  model: SubscriptionViewModel;
  sampleMode: boolean;
}) {
  const c = model.conclusion;
  if (!c?.title) {
    return <EmptyBlock title="订阅 · 结论" message="暂无结论" />;
  }
  return (
    <section className="hl" aria-labelledby="sub-conclusion">
      <div className="k">
        订阅 · 结论
        <SampleChip on={sampleMode} />
      </div>
      <h1 id="sub-conclusion" un-text="[1.55rem]" un-leading="[1.35]">
        {c.title}
      </h1>
      {c.text ? <p>{c.text}</p> : null}
    </section>
  );
}

function TotalsRow({ model }: { model: SubscriptionViewModel }) {
  const month = model.totalMonth;
  const year = model.totalYear;
  if (!month && !year) {
    return (
      <div un-grid="~ cols-1" un-sm="grid-cols-2" un-gap="3" un-mt="4">
        <EmptyBlock message="暂无合计" />
      </div>
    );
  }
  return (
    <div un-grid="~ cols-1" un-sm="grid-cols-2" un-gap="3" un-mt="4">
      {month ? <TotalCard data={month} showDelta /> : null}
      {year ? <TotalCard data={year} /> : null}
    </div>
  );
}

function TotalCard({
  data,
  showDelta = false,
}: {
  data: NonNullable<SubscriptionViewModel["totalMonth"]>;
  showDelta?: boolean;
}) {
  if (data.emptyText && data.value === 0) {
    return (
      <div
        un-bg="np-surface"
        un-border="~ solid np-line"
        un-rounded="np-sm"
        un-py="3"
        un-px="4"
        un-flex="~ col"
        un-gap="1"
      >
        <div
          un-text="[0.78rem] np-muted"
          un-flex="~ wrap"
          un-justify="between"
          un-gap="2"
          un-items="baseline"
        >
          {data.title || "合计"}
        </div>
        <p un-text="np-muted">{data.emptyText}</p>
      </div>
    );
  }
  const delta = showDelta ? formatSubDeltaMom(data.deltaMom) : null;
  const tone = showDelta ? subCompareTone(data.deltaMom) : "mut";
  return (
    <div
      un-bg="np-surface"
      un-border="~ solid np-line"
      un-rounded="np-sm"
      un-py="3"
      un-px="4"
      un-flex="~ col"
      un-gap="1"
    >
      <div
        un-text="[0.78rem] np-muted"
        un-flex="~ wrap"
        un-justify="between"
        un-gap="2"
        un-items="baseline"
      >
        <span>{data.title}</span>
        {data.label ? (
          <i un-not-italic="" un-text="[0.75rem]">
            {data.label}
          </i>
        ) : null}
      </div>
      <b un-text="[1.35rem]" un-font="tabular-nums">
        {formatSubSgd(data.value)}
      </b>
      {delta ? (
        <span
          un-text={
            tone === "pos"
              ? "[0.8125rem] np-green-deep"
              : tone === "neg"
                ? "[0.8125rem] np-danger"
                : "[0.8125rem] np-muted"
          }
          un-font="tabular-nums"
        >
          {delta}
        </span>
      ) : null}
    </div>
  );
}

function Next30Block({
  model,
  sampleMode,
}: {
  model: SubscriptionViewModel;
  sampleMode: boolean;
}) {
  const block = model.next30;
  const title = block?.title?.trim() || "未来 30 天续费";
  if (!block || (block.items.length === 0 && block.emptyText)) {
    return (
      <>
        <div className={"k-sec"}>
          <h2>
            {title}
            <SampleChip on={sampleMode} />
          </h2>
        </div>
        <EmptyBlock message={block?.emptyText ?? "未来 30 天无续费"} />
      </>
    );
  }
  if (block.items.length === 0) {
    return (
      <>
        <div className={"k-sec"}>
          <h2>
            {title}
            <SampleChip on={sampleMode} />
          </h2>
        </div>
        <EmptyBlock message={block.emptyText ?? "未来 30 天无续费"} />
      </>
    );
  }
  return (
    <>
      <div className={"k-sec"}>
        <h2>
          {title}
          <SampleChip on={sampleMode} />
        </h2>
        <span className={"r"}>按续费日升序</span>
      </div>
      <div
        un-bg="np-surface"
        un-border="~ solid np-line"
        un-rounded="np"
        un-overflow="hidden"
      >
        {block.items.map((row) => (
          <div
            key={`${row.service}-${row.date}`}
            className="k-subListRow"
            un-flex="~"
            un-justify="between"
            un-gap="3"
            un-items="baseline"
            un-py="3"
            un-px="4"
            un-border="b solid np-line"
            un-last="border-b-0"
          >
            <div un-min="w-0" un-grid="~" un-gap="0.5">
              <b un-text="[0.9rem]">{row.service}</b>
              <small un-text="[0.75rem] np-muted">
                {row.date} · 提醒 {row.remindOn} · {SUB_PAY_LABELS[row.pay]}
              </small>
            </div>
            <div
              className="k-subListVal"
              un-font="semibold tabular-nums"
              un-text="right"
              un-sm="whitespace-nowrap"
            >
              {formatSubAmountWithSgdNote(
                row.amount,
                row.currency,
                row.monthlySgd,
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function ByCategoryBlock({
  model,
  sampleMode,
}: {
  model: SubscriptionViewModel;
  sampleMode: boolean;
}) {
  const block = model.byCategory;
  const title = block?.title?.trim() || "按类别分布";
  if (!block || (block.points.length === 0 && block.emptyText)) {
    return (
      <>
        <div className={"k-sec"}>
          <h2>
            {title}
            <SampleChip on={sampleMode} />
          </h2>
        </div>
        <EmptyBlock message={block?.emptyText ?? "暂无类别分布"} />
      </>
    );
  }
  if (block.points.length === 0) {
    return (
      <>
        <div className={"k-sec"}>
          <h2>
            {title}
            <SampleChip on={sampleMode} />
          </h2>
        </div>
        <EmptyBlock message={block.emptyText ?? "暂无类别分布"} />
      </>
    );
  }
  const total = block.points.reduce((s, p) => s + p.value, 0);
  const sorted = [...block.points].sort((a, b) => b.value - a.value);
  return (
    <>
      <div className={"k-sec"}>
        <h2>
          {title}
          <SampleChip on={sampleMode} />
        </h2>
        <span className={"r"}>金额与占比均以文字标出</span>
      </div>
      <ul un-list="none" un-m="0" un-p="0" un-grid="~" un-gap="3">
        {sorted.map((p) => {
          const pct = total > 0 ? (p.value / total) * 100 : 0;
          const label = SUB_CATEGORY_LABELS[p.category] ?? p.category;
          return (
            <li key={p.category}>
              <div
                un-flex="~"
                un-justify="between"
                un-gap="3"
                un-text="[0.875rem]"
                un-mb="1"
                un-font="tabular-nums"
              >
                <span>{label}</span>
                <span>
                  {formatSubSgd(p.value)} · {formatSubPct(pct)}
                </span>
              </div>
              <div
                className="np-bar"
                un-mt="0"
                un-h="2"
                role="meter"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(pct)}
                aria-label={`${label} ${formatSubSgd(p.value)}，占 ${formatSubPct(pct)}`}
              >
                <span
                  className={`np-barFill ${subBarFillClass(pct)}`}
                  aria-hidden="true"
                />
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function AllTableBlock({
  model,
  sampleMode,
}: {
  model: SubscriptionViewModel;
  sampleMode: boolean;
}) {
  const block = model.all;
  const [sortKey, setSortKey] = useState<SubAllSortKey>("monthly_sgd");
  const title = block?.title?.trim() || "全部订阅";

  const rows = (() => {
    if (!block) return [];
    const copy = [...block.items];
    if (sortKey === "next_renewal") {
      copy.sort((a, b) => a.nextRenewal.localeCompare(b.nextRenewal));
    } else {
      copy.sort((a, b) => b.monthlySgd - a.monthlySgd);
    }
    return copy;
  })();

  if (!block || (block.items.length === 0 && block.emptyText)) {
    return (
      <>
        <div className={"k-sec"}>
          <h2>
            {title}
            <SampleChip on={sampleMode} />
          </h2>
        </div>
        <EmptyBlock message={block?.emptyText ?? "暂无订阅条目"} />
      </>
    );
  }
  if (block.items.length === 0) {
    return (
      <>
        <div className={"k-sec"}>
          <h2>
            {title}
            <SampleChip on={sampleMode} />
          </h2>
        </div>
        <EmptyBlock message={block.emptyText ?? "暂无订阅条目"} />
      </>
    );
  }

  return (
    <>
      <div className={"k-sec"}>
        <h2>
          {title}
          <SampleChip on={sampleMode} />
        </h2>
        <div className={"k-tools"} role="group" aria-label="排序">
          <span className={"r"}>排序</span>
          <div className={"k-seg"}>
            <button
              type="button"
              className={sortKey === "monthly_sgd" ? "opt on" : "opt"}
              aria-pressed={sortKey === "monthly_sgd"}
              onClick={() => setSortKey("monthly_sgd")}
            >
              月费折合
            </button>
            <button
              type="button"
              className={sortKey === "next_renewal" ? "opt on" : "opt"}
              aria-pressed={sortKey === "next_renewal"}
              onClick={() => setSortKey("next_renewal")}
            >
              续费日
            </button>
          </div>
        </div>
      </div>
      <div className={"k-subTblWrap"}>
        <table className={"k-tbl k-subTbl"}>
          <thead>
            <tr>
              <th className={"l"} scope="col">
                服务
              </th>
              <th className={"l"} scope="col">
                类别
              </th>
              <th scope="col">金额</th>
              <th scope="col">周期</th>
              <th scope="col">月费折合</th>
              <th scope="col">续费日</th>
              <th className={"l"} scope="col">
                支付
              </th>
              <th scope="col">标记</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const flagLabel = SUB_FLAG_LABELS[row.flag];
              return (
                <tr key={`${row.service}-${row.nextRenewal}`}>
                  <td className={"l"} data-label="服务">
                    <b>{row.service}</b>
                    {row.autoRenew ? (
                      <small className={"k-subAuto"}>自动续费</small>
                    ) : (
                      <small className={"k-subAuto mut"}>手动</small>
                    )}
                  </td>
                  <td className={"l"} data-label="类别">
                    {SUB_CATEGORY_LABELS[row.category] ?? row.category}
                  </td>
                  <td data-label="金额">
                    {formatSubAmountWithSgdNote(
                      row.amount,
                      row.currency,
                      row.currency === "SGD" ? undefined : row.monthlySgd,
                    )}
                  </td>
                  <td data-label="周期">
                    {SUB_CYCLE_LABELS[row.cycle] ?? row.cycle}
                  </td>
                  <td data-label="月费折合">{formatSubSgd(row.monthlySgd)}</td>
                  <td data-label="续费日">{row.nextRenewal}</td>
                  <td className={"l"} data-label="支付">
                    {SUB_PAY_LABELS[row.pay]}
                  </td>
                  <td data-label="标记">
                    {flagLabel ? (
                      <span className={"chip chipNeutral"}>{flagLabel}</span>
                    ) : (
                      <span className={"mut"}>—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

function ByCardBlock({
  model,
  sampleMode,
}: {
  model: SubscriptionViewModel;
  sampleMode: boolean;
}) {
  const block = model.byCard;
  const title = block?.title?.trim() || "按支付方式";
  if (!block || block.items.length === 0) {
    return (
      <>
        <div className={"k-sec"}>
          <h2>
            {title}
            <SampleChip on={sampleMode} />
          </h2>
        </div>
        <EmptyBlock message={block?.emptyText ?? "暂无支付方式合计"} />
      </>
    );
  }
  return (
    <>
      <div className={"k-sec"}>
        <h2>
          {title}
          <SampleChip on={sampleMode} />
        </h2>
      </div>
      <div un-grid="~ cols-1" un-sm="grid-cols-3" un-gap="3">
        {block.items.map((row) => (
          <div
            key={row.pay}
            un-bg="np-surface"
            un-border="~ solid np-line"
            un-rounded="np-sm"
            un-py="3"
            un-px="4"
            un-flex="~ col"
            un-gap="1"
          >
            <div un-text="[0.78rem] np-muted">{SUB_PAY_LABELS[row.pay]}</div>
            <b un-text="[1.15rem]" un-font="tabular-nums">
              {formatSubSgd(row.monthlySgd)}
            </b>
            <small un-text="np-muted">{row.count} 项</small>
          </div>
        ))}
      </div>
    </>
  );
}

function ReviewBlock({
  model,
  sampleMode,
}: {
  model: SubscriptionViewModel;
  sampleMode: boolean;
}) {
  const block = model.review;
  const title = block?.title?.trim() || "复核建议";
  if (!block || block.items.length === 0) {
    return (
      <>
        <div className={"k-sec"}>
          <h2>
            {title}
            <SampleChip on={sampleMode} />
          </h2>
        </div>
        <EmptyBlock message={block?.emptyText ?? "暂无复核建议"} />
      </>
    );
  }
  return (
    <>
      <div className={"k-sec"}>
        <h2>
          {title}
          <SampleChip on={sampleMode} />
        </h2>
      </div>
      <ul un-list="none" un-m="0" un-p="0" un-grid="~" un-gap="3">
        {block.items.map((row) => (
          <li
            key={`${row.service}-${row.reason}`}
            un-bg="np-surface"
            un-border="~ solid np-line"
            un-rounded="np-sm"
            un-py="3"
            un-px="4"
          >
            <div
              un-flex="~ wrap"
              un-justify="between"
              un-gap="2"
              un-items="center"
            >
              <b>{row.service}</b>
              <span className="chip chipNeutral">
                {SUB_REVIEW_REASON_LABELS[row.reason]}
              </span>
            </div>
            {row.note ? (
              <p un-m="0" un-mt="1" un-text="[0.875rem] np-muted">
                {row.note}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </>
  );
}

function TodosBlock({
  model,
  sampleMode,
}: {
  model: SubscriptionViewModel;
  sampleMode: boolean;
}) {
  const block = model.todos;
  const title = block?.title?.trim() || "待办";
  if (!block || block.items.length === 0) {
    return (
      <>
        <div className={"k-sec"}>
          <h2>
            {title}
            <SampleChip on={sampleMode} />
          </h2>
        </div>
        <EmptyBlock message={block?.emptyText ?? "暂无待办"} />
      </>
    );
  }
  return (
    <>
      <div className={"k-sec"}>
        <h2>
          {title}
          <SampleChip on={sampleMode} />
        </h2>
      </div>
      <div className={"card"}>
        <ul className={"ck"}>
          {block.items.map((item) => {
            const liClass = [
              item.overdue ? "k-late" : "",
              item.irreversible ? "k-risk" : "",
            ]
              .filter(Boolean)
              .join(" ");
            return (
              <li key={item.title} className={liClass || undefined}>
                <span className={"box"} role="img" aria-label="未完成" />
                <div>
                  <span className={"t"}>{item.title}</span>
                  <span className={"sub"}>{item.sub}</span>
                </div>
                <div className={"r"}>
                  {item.irreversible ? (
                    <span className={"k-badgeRed"}>！ 不可逆</span>
                  ) : null}
                  {item.overdue ? (
                    <span className={"chip k-chipRed"}>！ {item.due}</span>
                  ) : item.info ? (
                    <span className={"chip k-chipInfo"}>{item.due}</span>
                  ) : (
                    <span className={"chip chipNeutral"}>{item.due}</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}

function AssumptionsBlock({ model }: { model: SubscriptionViewModel }) {
  const block = model.assumptions;
  if (!block || (!block.text && block.emptyText)) {
    return (
      <EmptyBlock
        title={block?.title ?? "估算说明"}
        message={block?.emptyText ?? "暂无估算说明"}
      />
    );
  }
  if (!block.text) {
    return <EmptyBlock title={block.title} message="暂无估算说明" />;
  }
  const lines = block.text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  return (
    <div className="note" un-mt="4">
      <h3>{block.title || "估算说明"}</h3>
      <ul>
        {lines.map((line) => (
          <li key={line.slice(0, 32)}>{line}</li>
        ))}
      </ul>
    </div>
  );
}
