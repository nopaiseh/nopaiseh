import { BankProgressBar } from "./BankProgressBar";
import { BankStatusChip } from "./BankStatusChip";
import {
  BANK_EMPTY,
  BANK_NOT_STARTED,
  bankCompareArrow,
  bankCompareTone,
  formatBankCompare,
  formatBankMoney,
  formatBankProgressPct,
  isBankNetNegative,
  isBankProgressOver,
  splitBankConclusionTitle,
} from "./bankFormat";
import type { BankViewModel } from "./bankModel";
import { EmptyBlock } from "../shared/EmptyBlock";

export function BankOverview({
  model,
  sampleMode = false,
}: {
  model: BankViewModel;
  sampleMode?: boolean;
}) {
  return (
    <div className={"k-bankPanel"}>
      <ConclusionCard model={model} sampleMode={sampleMode} />
      <NetStats model={model} />
      <AccountsTable model={model} sampleMode={sampleMode} />
      <LiabAndTodos model={model} sampleMode={sampleMode} />
    </div>
  );
}

function ConclusionCard({
  model,
  sampleMode,
}: {
  model: BankViewModel;
  sampleMode: boolean;
}) {
  const c = model.conclusion;
  if (!c?.title) {
    return <EmptyBlock title="银行户口 · 结论" message="暂无结论" />;
  }
  const parts = splitBankConclusionTitle(c.title);
  return (
    <section className="hl" aria-labelledby="bank-conclusion">
      <div className="k">
        银行户口 · 结论
        {sampleMode ? (
          <span className="chip chipSample">示意数据</span>
        ) : null}
      </div>
      <h1 id="bank-conclusion">
        {parts.map((p, i) =>
          p.danger ? (
            <em key={i} un-text="np-danger">
              {p.text}
            </em>
          ) : (
            <span key={i}>{p.text}</span>
          ),
        )}
      </h1>
      {c.body ? <p>{c.body}</p> : null}
      {c.urgent ? (
        <p
          un-m="0"
          un-mt="3"
          un-flex="~"
          un-gap="2"
          un-items="start"
          un-bg="np-danger-bg"
          un-text="[0.875rem] np-danger"
          un-rounded="np-sm"
          un-py="2"
          un-px="3"
          un-font="semibold"
          un-leading="[1.55]"
        >
          <span className="chip chipRed" un-mt="[0.05rem]" un-flex="none">
            最紧
          </span>
          {c.urgent}
        </p>
      ) : null}
    </section>
  );
}

function NetStats({ model }: { model: BankViewModel }) {
  const net = model.net;
  if (!net) {
    return (
      <div un-grid="~ cols-2" un-sm="grid-cols-3" un-gap="3" un-mt="4">
        <EmptyBlock message="暂无净额数据" />
      </div>
    );
  }
  const neg = isBankNetNegative(net.net);
  return (
    <div un-grid="~ cols-2" un-sm="grid-cols-3" un-gap="3" un-mt="4">
      <div
        un-col="span-full"
        un-sm="col-auto"
        un-bg={neg ? "np-danger-bg" : "np-surface"}
        un-border={
          neg
            ? "~ solid [var(--np-chip-danger-border)]"
            : "~ solid np-line"
        }
        un-rounded="np-sm"
        un-py="3"
        un-px="4"
      >
        <div un-text="[0.78rem] np-muted">净额</div>
        <b
          un-text={neg ? "[1.35rem] np-danger" : "[1.35rem]"}
          un-font="tabular-nums"
        >
          {formatBankMoney(net.net)}
        </b>
      </div>
      <div
        un-bg="np-surface"
        un-border="~ solid np-line"
        un-rounded="np-sm"
        un-py="3"
        un-px="4"
      >
        <div un-text="[0.78rem] np-muted">现金合计</div>
        <b un-text="[1.35rem]" un-font="tabular-nums">
          {formatBankMoney(net.cashTotal)}
        </b>
      </div>
      <div
        un-bg="np-surface"
        un-border="~ solid np-line"
        un-rounded="np-sm"
        un-py="3"
        un-px="4"
      >
        <div un-text="[0.78rem] np-muted">负债合计</div>
        <b un-text="[1.35rem]" un-font="tabular-nums">
          {formatBankMoney(net.liabTotal)}
        </b>
      </div>
    </div>
  );
}

function AccountsTable({
  model,
  sampleMode,
}: {
  model: BankViewModel;
  sampleMode: boolean;
}) {
  if (model.groups.length === 0) {
    return (
      <>
        <div className={"k-sec"}>
          <h2>
            户口余额
            {sampleMode ? (
              <span className={"chip chipSample"}>示意数据</span>
            ) : null}
          </h2>
        </div>
        <EmptyBlock message="暂无户口余额" />
      </>
    );
  }

  const asOfLabel = model.asOf
    ? model.asOf.startsWith("截至")
      ? model.asOf
      : `截至 ${model.asOf}`
    : "";

  return (
    <>
      <div className={"k-sec"}>
        <h2>
          户口余额
          {sampleMode ? (
            <span className={"chip chipSample"}>示意数据</span>
          ) : null}
        </h2>
        {asOfLabel ? <span className={"r"}>{asOfLabel}</span> : null}
      </div>
      <div
        un-bg="np-surface"
        un-border="~ solid np-line"
        un-rounded="np"
        un-overflow="hidden"
      >
        {model.groups.map((g) => (
          <div key={g.id}>
            <div
              un-flex="~"
              un-justify="between"
              un-py="2"
              un-px="4"
              un-bg="np-green-soft"
              un-text="[0.78rem] np-green-deep"
              un-font="bold"
            >
              <span>{g.label}</span>
              <small un-font="medium" un-text="np-muted">
                小计{" "}
                {g.subtotal === null ? BANK_EMPTY : formatBankMoney(g.subtotal)}
              </small>
            </div>
            {g.accounts.map((acc) => {
              const prog = acc.progress;
              const noTarget = prog?.status === "no_target";
              const over = prog ? isBankProgressOver(prog.progress) : false;
              const warn = prog?.status === "behind" && !over;
              return (
                <div
                  key={acc.accountKey}
                  un-grid="~ cols-[1fr_auto]"
                  un-sm720="grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.3fr)]"
                  un-gap="x-3 y-0.5"
                  un-items="center"
                  un-py="3"
                  un-px="4"
                  un-border="b solid np-line"
                  un-last="border-b-0"
                  un-text="[0.875rem]"
                >
                  <div>
                    <b un-text="[0.9rem]">
                      <span
                        className={`k-bankSw k-bankSw-${acc.accountKey}`}
                        aria-hidden="true"
                      />
                      {acc.name}
                    </b>
                    {acc.roleTag ? (
                      <small un-text="[0.75rem] np-muted" un-ml="2">
                        {acc.roleTag}
                      </small>
                    ) : null}
                  </div>
                  <div
                    un-font={
                      acc.value === null
                        ? "medium tabular-nums"
                        : "bold tabular-nums"
                    }
                    un-text={
                      acc.value === null
                        ? "[1.05rem] right np-muted"
                        : "[1.05rem] right"
                    }
                  >
                    {formatBankMoney(acc.value)}
                  </div>
                  <div
                    un-col="span-full"
                    un-sm720="col-auto justify-end"
                    un-text="[0.78rem] np-ink"
                    un-flex="~ wrap"
                    un-gap="x-3 y-1"
                    un-justify="start"
                  >
                    {acc.value !== null ? (
                      <>
                        <span>
                          比上月{" "}
                          <CompareValue value={acc.deltaMom} />
                        </span>
                        <span>
                          比年初{" "}
                          <CompareValue value={acc.ytd} />
                        </span>
                      </>
                    ) : null}
                  </div>
                  {prog ? (
                    noTarget ? (
                      <div
                        un-col="span-full"
                        un-flex="~"
                        un-items="center"
                        un-gap="2"
                        un-min="w-0"
                        un-mt="0.5"
                        un-text="[0.8rem] np-muted"
                        un-font="semibold"
                      >
                        <span>{BANK_NOT_STARTED}</span>
                        <BankStatusChip
                          status={prog.status}
                          progress={prog.progress}
                          statusText={prog.statusText}
                        />
                      </div>
                    ) : (
                      <div
                        un-col="span-full"
                        un-flex="~"
                        un-items="center"
                        un-gap="2"
                        un-min="w-0"
                        un-mt="0.5"
                      >
                        <BankProgressBar
                          progress={prog.progress}
                          warn={warn}
                        />
                        <span
                          un-text={
                            over
                              ? "[0.75rem] np-danger"
                              : "[0.75rem]"
                          }
                          un-font="bold tabular-nums"
                          un-whitespace="nowrap"
                        >
                          {formatBankProgressPct(prog.progress, {
                            hasTarget: true,
                          })}
                        </span>
                        <BankStatusChip
                          status={prog.status}
                          progress={prog.progress}
                          statusText={prog.statusText}
                        />
                      </div>
                    )
                  ) : (
                    <div
                      un-col="span-full"
                      un-flex="~"
                      un-items="center"
                      un-gap="2"
                      un-min="w-0"
                      un-mt="0.5"
                      un-text="[0.8rem] np-muted"
                      un-font="semibold"
                    >
                      <span>{BANK_NOT_STARTED}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </>
  );
}

function CompareValue({ value }: { value: number | undefined }) {
  if (value === undefined) {
    return <b className={"mut"}>—</b>;
  }
  const tone = bankCompareTone(value);
  const arrow = bankCompareArrow(value);
  const cls =
    tone === "pos" ? "pos" : tone === "neg" ? "neg" : "mut";
  return (
    <b className={cls}>
      {arrow ? `${arrow} ` : ""}
      {formatBankCompare(value)}
    </b>
  );
}

function LiabAndTodos({
  model,
  sampleMode,
}: {
  model: BankViewModel;
  sampleMode: boolean;
}) {
  const liab = model.liab;
  const todos = model.todos;
  const liabTotal =
    liab && liab.length > 0
      ? liab.reduce((s, x) => s + x.amount, 0)
      : model.net?.liabTotal;

  return (
    <>
      <div className={"k-sec"}>
        <h2>
          负债与待办
          {sampleMode ? (
            <span className={"chip chipSample"}>示意数据</span>
          ) : null}
        </h2>
      </div>
      <div un-grid="~ cols-1" un-sm="grid-cols-2" un-gap="3">
        <div className="card">
          <h3>待扣负债</h3>
          {!liab || liab.length === 0 ? (
            <p className="mut" un-mt="2">
              {BANK_EMPTY}
            </p>
          ) : (
            <div un-grid="~" un-gap="1" un-text="[0.875rem]" un-mt="2">
              {liab.map((row, idx) => (
                <div
                  key={`${row.title}-${row.due}`}
                  un-flex="~"
                  un-justify="between"
                  un-gap="2"
                  un-items="baseline"
                  un-border={idx > 0 ? "t solid np-line" : undefined}
                  un-pt={idx > 0 ? "1" : undefined}
                >
                  <span un-text="np-muted">
                    {row.title}{" "}
                    <small className="mut">到期 {row.due}</small>
                  </span>
                  <b
                    un-font="semibold tabular-nums"
                    un-whitespace="nowrap"
                    un-text="np-ink"
                  >
                    {formatBankMoney(row.amount)}
                  </b>
                </div>
              ))}
              <div
                un-flex="~"
                un-justify="between"
                un-gap="2"
                un-items="baseline"
                un-border="t solid np-line"
                un-pt="1"
              >
                <span un-text="np-muted">
                  <b un-text="np-ink">负债合计</b>
                </span>
                <b
                  un-font="semibold tabular-nums"
                  un-whitespace="nowrap"
                  un-text="np-ink"
                >
                  {liabTotal == null
                    ? BANK_EMPTY
                    : formatBankMoney(liabTotal)}
                </b>
              </div>
            </div>
          )}
        </div>
        <div className="card">
          <h3>待办</h3>
          {!todos || todos.length === 0 ? (
            <p className="mut" un-mt="2">
              {BANK_EMPTY}
            </p>
          ) : (
            <ul
              className="k-bankTodo"
              un-mt="2"
              un-pl="4"
              un-text="[0.9rem]"
              un-leading="[1.7]"
            >
              {todos.map((t, i) => (
                <li key={`todo-${i}-${t.title}`}>{t.title}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
