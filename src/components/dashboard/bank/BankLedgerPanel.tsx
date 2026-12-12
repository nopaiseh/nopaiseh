import {
  BANK_EMPTY,
  formatBankMoney,
  isBankNetNegative,
} from "./bankFormat";
import type { BankLedgerMonth, BankViewModel } from "./bankModel";
import { BANK_LEDGER_CATEGORY_LABELS } from "./bankTheme";
import { EmptyBlock } from "../shared/EmptyBlock";

/** 流水页：按月倒序折叠；收入/支出条；说明。 */
export function BankLedgerPanel({
  model,
  sampleMode = false,
}: {
  model: BankViewModel;
  sampleMode?: boolean;
}) {
  // 前端按月份倒序（服务端不保证顺序）
  const months = model.ledger
    ? [...model.ledger].sort((a, b) => b.month.localeCompare(a.month))
    : null;

  return (
    <div className={"k-bankPanel"}>
      <div className={"k-sec"}>
        <h2>
          流水
          {sampleMode ? (
            <span className={"chip chipSample"}>示意数据</span>
          ) : null}
        </h2>
        <span className={"r"}>按月倒序 · 只记类别 · 内部转账不计</span>
      </div>

      {!months || months.length === 0 ? (
        <EmptyBlock message="暂无流水" />
      ) : (
        <div
          un-bg="np-surface"
          un-border="~ solid np-line"
          un-rounded="np"
          un-overflow="hidden"
        >
          {months.map((m, idx) => (
            <MonthBlock key={m.month} month={m} defaultOpen={idx === 0} />
          ))}
        </div>
      )}

      <div className="card" un-mt="4">
        <h3>说明</h3>
        {!model.assumptions || model.assumptions.length === 0 ? (
          <p className="mut" un-mt="2">
            {BANK_EMPTY}
          </p>
        ) : (
          <ul un-mt="2" un-pl="4" un-text="[0.9rem]" un-leading="[1.7]">
            {model.assumptions.map((line, i) => (
              <li key={`assumption-${i}`}>{line}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function MonthBlock({
  month,
  defaultOpen,
}: {
  month: BankLedgerMonth;
  defaultOpen: boolean;
}) {
  const net = month.inTotal - month.outTotal;
  const netNeg = isBankNetNegative(net);
  const inLines = month.lines.filter((l) => l.kind === "in");
  const outLines = month.lines.filter((l) => l.kind === "out");
  const inMax = Math.max(1, ...inLines.map((l) => l.amount));
  const outMax = Math.max(1, ...outLines.map((l) => l.amount));

  const netLabel =
    net === 0
      ? `净 ${formatBankMoney(0, 0)}`
      : net > 0
        ? `净 +${formatBankMoney(net, 0).replace(/^S\$/, "S$")}`
        : `净 ${formatBankMoney(net, 0)}`;

  return (
    <details
      className="k-bankMo"
      un-border="b solid np-line"
      un-last="border-b-0"
      open={defaultOpen}
    >
      <summary
        un-list="none"
        un-cursor="pointer"
        un-flex="~ wrap"
        un-justify="between"
        un-gap="2"
        un-items="center"
        un-py="3"
        un-px="4"
      >
        <b un-text="[1rem]">{month.month}</b>
        <span
          un-flex="~ wrap"
          un-gap="4"
          un-text="[0.8125rem]"
          un-font="tabular-nums"
          un-items="center"
        >
          <span>
            收入{" "}
            <b className="pos">{formatBankMoney(month.inTotal, 0)}</b>
          </span>
          <span>
            支出 <b>{formatBankMoney(month.outTotal, 0)}</b>
          </span>
          <span className={netNeg ? "chip chipWarn" : "chip chipOk"}>
            {netLabel}
          </span>
        </span>
      </summary>
      <div
        un-px="4"
        un-pb="4"
        un-grid="~ cols-1"
        un-sm="grid-cols-2"
        un-gap="x-8 y-0"
      >
        <div>
          <h4
            un-mt="2"
            un-mb="0.5"
            un-text="[0.75rem] np-muted"
            un-font="semibold"
          >
            收入
          </h4>
          {inLines.length === 0 ? (
            <p className="mut" un-text="[0.8125rem]">
              {BANK_EMPTY}
            </p>
          ) : (
            inLines.map((line, idx) => (
              <LedgerLine
                key={`in-${line.category}-${idx}`}
                label={categoryLabel(line.category)}
                amount={line.amount}
                max={inMax}
                tone="in"
              />
            ))
          )}
        </div>
        <div>
          <h4
            un-mt="2"
            un-mb="0.5"
            un-text="[0.75rem] np-muted"
            un-font="semibold"
          >
            支出
          </h4>
          {outLines.length === 0 ? (
            <p className="mut" un-text="[0.8125rem]">
              {BANK_EMPTY}
            </p>
          ) : (
            outLines.map((line, idx) => (
              <LedgerLine
                key={`out-${line.category}-${idx}`}
                label={categoryLabel(line.category)}
                amount={line.amount}
                max={outMax}
                tone="out"
              />
            ))
          )}
        </div>
      </div>
    </details>
  );
}

function categoryLabel(category: string): string {
  return BANK_LEDGER_CATEGORY_LABELS[category] ?? category;
}

function LedgerLine({
  label,
  amount,
  max,
  tone,
}: {
  label: string;
  amount: number;
  max: number;
  tone: "in" | "out";
}) {
  const pct = Math.max(3, Math.round((amount / max) * 100));
  return (
    <div
      un-grid="~ cols-[5.2rem_1fr_5.5rem]"
      un-gap="2"
      un-items="center"
      un-text="[0.8125rem]"
      un-py="0.5"
    >
      <span>{label}</span>
      <div un-h="[6px]" un-bg="np-bg-soft" un-rounded="[9px]" un-overflow="hidden">
        <svg
          className="block w-full h-full"
          viewBox="0 0 100 6"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <rect
            x={0}
            y={0}
            width={pct}
            height={6}
            className={tone === "in" ? "k-bankLedIn" : "k-bankLedOut"}
          />
        </svg>
      </div>
      <em un-not-italic="" un-text="right" un-font="tabular-nums">
        {formatBankMoney(amount, 0)}
      </em>
    </div>
  );
}
