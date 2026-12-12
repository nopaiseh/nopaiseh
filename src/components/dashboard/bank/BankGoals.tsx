import { BankProgressBar } from "./BankProgressBar";
import { BankStatusChip } from "./BankStatusChip";
import {
  BANK_EMPTY,
  BANK_NOT_STARTED,
  bankAllocFill,
  formatBankMilestoneLabel,
  formatBankMoney,
  formatBankOvershootLabel,
  formatBankProgressPct,
  formatBankProgressValue,
  isBankProgressOver,
} from "./bankFormat";
import type { BankProgressItem, BankViewModel } from "./bankModel";
import { BANK_ALLOC_STATUS_LABELS } from "./bankTheme";
import { EmptyBlock } from "../shared/EmptyBlock";

/** 目标页：进度列表 + 拨款计划。 */
export function BankGoals({
  model,
  sampleMode = false,
}: {
  model: BankViewModel;
  sampleMode?: boolean;
}) {
  return (
    <div className={"k-bankPanel"}>
      <GoalsList model={model} sampleMode={sampleMode} />
      <AllocCard model={model} sampleMode={sampleMode} />
    </div>
  );
}

function GoalsList({
  model,
  sampleMode,
}: {
  model: BankViewModel;
  sampleMode: boolean;
}) {
  const items = orderedProgress(model);
  if (items.length === 0) {
    return (
      <>
        <div className={"k-sec"}>
          <h2>
            年度目标
            {sampleMode ? (
              <span className={"chip chipSample"}>示意数据</span>
            ) : null}
          </h2>
          <span className={"r"}>按户口 · 含每月需存、截止与里程碑</span>
        </div>
        <EmptyBlock message="暂无目标" />
      </>
    );
  }

  return (
    <>
      <div className={"k-sec"}>
        <h2>
          年度目标
          {sampleMode ? (
            <span className={"chip chipSample"}>示意数据</span>
          ) : null}
        </h2>
        <span className={"r"}>按户口 · 含每月需存、截止与里程碑</span>
      </div>
      <div className="card" un-p="0">
        {items.map((item) => (
          <GoalRow key={item.key} item={item} model={model} />
        ))}
      </div>
    </>
  );
}

function orderedProgress(model: BankViewModel): BankProgressItem[] {
  // 与概览户口顺序一致：按分组内账户顺序，再挂 progress
  const order: string[] = [];
  for (const g of model.groups) {
    for (const a of g.accounts) order.push(a.accountKey);
  }
  const byAcc = new Map(model.progress.map((p) => [p.accountKey, p]));
  const seen = new Set<string>();
  const out: BankProgressItem[] = [];
  for (const key of order) {
    const p = byAcc.get(key as never);
    if (p && !seen.has(p.key)) {
      seen.add(p.key);
      out.push(p);
    }
  }
  for (const p of model.progress) {
    if (!seen.has(p.key)) out.push(p);
  }
  return out;
}

function accountName(
  model: BankViewModel,
  accountKey: string,
): string {
  for (const g of model.groups) {
    for (const a of g.accounts) {
      if (a.accountKey === accountKey) return a.name;
    }
  }
  return accountKey;
}

function GoalRow({
  item,
  model,
}: {
  item: BankProgressItem;
  model: BankViewModel;
}) {
  const noTarget = item.status === "no_target";
  const over = isBankProgressOver(item.progress);
  const warn = item.status === "behind" && !over;
  const accName = accountName(model, item.accountKey);
  const dueBit = item.due ? ` · 截止 ${item.due}` : "";
  const currentLabel = formatBankProgressValue(item.value, item.unit);
  const targetLabel = formatBankProgressValue(item.target, item.unit);
  const rangeText = `${currentLabel} / ${targetLabel}`;

  return (
    <div
      un-grid="~ cols-1"
      un-nav="grid-cols-[190px_minmax(0,1fr)_260px] gap-x-6"
      un-gap="2"
      un-items="center"
      un-py="4"
      un-px="5"
      un-border="b solid np-line"
      un-last="border-b-0"
      un-bg={
        noTarget
          ? "[color-mix(in_srgb,var(--np-bg-soft)_70%,var(--np-surface))]"
          : undefined
      }
    >
      <h4 un-m="0" un-text="[0.92rem]">
        {item.title}
        <small
          un-block=""
          un-font="normal"
          un-text="[0.76rem] np-muted"
          un-mt="0.5"
        >
          {accName}
          {dueBit}
        </small>
      </h4>
      {noTarget ? (
        <div un-text="[1.1rem] np-muted" un-font="bold">
          {BANK_NOT_STARTED}
        </div>
      ) : (
        <div>
          <BankProgressBar
            progress={item.progress}
            warn={warn}
            valueText={rangeText}
            label={`${item.title} ${rangeText}`}
          />
          <div un-mt="2">
            <BankStatusChip
              status={item.status}
              progress={item.progress}
              statusText={item.statusText}
            />
          </div>
          {item.milestones.length > 0 ? (
            <div un-flex="~ wrap" un-gap="1" un-mt="1">
              {item.milestones.map((m) => (
                <span
                  key={`${m.t}-${m.amount}`}
                  un-text="[0.72rem] np-muted"
                  un-bg="np-bg-soft"
                  un-border="~ solid np-line"
                  un-rounded="full"
                  un-py="0.5"
                  un-px="2"
                  un-font="tabular-nums"
                >
                  {formatBankMilestoneLabel(m.t, m.amount, item.unit)}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      )}
      <div un-grid="~" un-gap="1" un-text="[0.82rem]">
        {noTarget ? (
          <div un-flex="~" un-justify="between" un-gap="2">
            <span un-text="np-muted">状态</span>
            <b un-font="tabular-nums">{item.statusText || BANK_NOT_STARTED}</b>
          </div>
        ) : (
          <>
            <div un-flex="~" un-justify="between" un-gap="2">
              <span un-text="np-muted">当前 / 目标</span>
              <b className={over ? "neg" : undefined} un-font="tabular-nums">
                {rangeText}
              </b>
            </div>
            <div un-flex="~" un-justify="between" un-gap="2">
              <span un-text="np-muted">进度</span>
              <b className={over ? "neg" : undefined} un-font="tabular-nums">
                {formatBankProgressPct(item.progress, { hasTarget: true })}
                {over
                  ? ` · ${formatBankOvershootLabel(item.progress)}`
                  : ""}
              </b>
            </div>
            {item.monthlyNeeded != null ? (
              <div un-flex="~" un-justify="between" un-gap="2">
                <span un-text="np-muted">每月需存</span>
                <b un-font="tabular-nums">{formatBankMoney(item.monthlyNeeded)}</b>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

function AllocCard({
  model,
  sampleMode,
}: {
  model: BankViewModel;
  sampleMode: boolean;
}) {
  const alloc = model.alloc;
  if (!alloc) {
    return (
      <div un-mt="4">
        <EmptyBlock title="拨款计划 vs 实际" message={BANK_EMPTY} />
      </div>
    );
  }

  const subtitle =
    alloc.title ||
    (alloc.month ? `拨款月份 ${alloc.month}` : "");

  return (
    <div className="card" un-mt="4">
      <h3>
        拨款计划 vs 实际
        {sampleMode ? (
          <span className="chip chipSample" un-ml="2">
            示意数据
          </span>
        ) : null}
      </h3>
      {subtitle ? (
        <p className="mut" un-mt="1" un-mb="3" un-text="[0.8rem]">
          {subtitle}
        </p>
      ) : null}
      {alloc.rows.length === 0 ? (
        <p className="mut">{BANK_EMPTY}</p>
      ) : (
        <div un-grid="~" un-gap="2">
          {alloc.rows.map((row) => {
            const fill = bankAllocFill(row.planned, row.actual ?? 0);
            const statusLabel =
              BANK_ALLOC_STATUS_LABELS[row.status] ?? row.status;
            const chipCls =
              row.status === "done"
                ? "chip chipOk"
                : row.status === "partial"
                  ? "chip chipWarn"
                  : row.status === "over"
                    ? "chip chipRed"
                    : "chip chipNeutral";
            const over = fill.over;
            return (
              <div
                key={`${row.accountKey}-${row.label}`}
                un-grid="~ cols-[1fr_auto]"
                un-sm="grid-cols-[7rem_1fr_auto]"
                un-gap="x-3 y-1"
                un-items="center"
                un-text="[0.875rem]"
              >
                <span un-font="semibold">
                  <span
                    className={`k-bankSw k-bankSw-${row.accountKey}`}
                    aria-hidden="true"
                  />
                  {row.label}
                </span>
                <div
                  un-min="w-0"
                  un-col="span-full"
                  un-order="3"
                  un-sm="col-auto order-none"
                >
                  {over ? (
                    <BankProgressBar progress={(row.actual! / row.planned) * 100} />
                  ) : (
                    <BankProgressBar
                      progress={
                        row.planned > 0
                          ? ((row.actual ?? 0) / row.planned) * 100
                          : 0
                      }
                      warn={row.status === "partial"}
                    />
                  )}
                </div>
                <span className={chipCls}>{statusLabel}</span>
                <span
                  un-col="span-full"
                  un-font="tabular-nums"
                  un-text="[0.8rem] np-muted"
                >
                  计划{" "}
                  <b un-text="np-ink" un-font="semibold">
                    {formatBankMoney(row.planned)}
                  </b>
                  {" · "}
                  实际{" "}
                  <b
                    className={over ? "neg" : undefined}
                    un-text={over ? undefined : "np-ink"}
                    un-font="semibold"
                  >
                    {row.actual === undefined
                      ? BANK_EMPTY
                      : formatBankMoney(row.actual)}
                  </b>
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
