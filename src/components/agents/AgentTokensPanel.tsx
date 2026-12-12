"use client";

import { useRouter } from "next/navigation";
import { useId, useMemo, useState, useTransition, type FormEvent } from "react";
import {
  DASHBOARD_CATEGORIES,
  isKnownDashboardCategory,
  normalizeDashboardCategories,
  normalizeDashboardCategory,
} from "@/lib/dashboard/category";
import type {
  AgentTokenListItem,
  AgentWithTokens,
} from "@/lib/owner-agent-tokens-types";
import {
  issueAgentTokenWithPasskey,
  patchAgentTokenMeta,
  PasskeyError,
  revokeAgentTokenWithPasskey,
  setAgentDashboardAccessWithPasskey,
} from "@/lib/ui/passkey-client";
import { categoryLabel } from "../dashboard/shared/labels";
import { FingerprintIcon } from "../auth/FingerprintIcon";

/** Client-safe canonicalize (avoid importing categories-hash → node:crypto). */
function canonicalizeCategories(categories: readonly string[]): string[] {
  return [...normalizeDashboardCategories(categories)].sort();
}

function formatWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleString("zh-CN", {
      hour12: false,
      timeZone: "Asia/Singapore",
    });
  } catch {
    return iso;
  }
}

function sameCategorySet(a: readonly string[], b: readonly string[]): boolean {
  const left = canonicalizeCategories(a);
  const right = canonicalizeCategories(b);
  if (left.length !== right.length) return false;
  return left.every((v, i) => v === right[i]);
}

function CategoryChips({ categories }: { categories: string[] }) {
  if (categories.length === 0) {
    return <span className={"np-role"}>无看板权限</span>;
  }
  return (
    <span un-inline="flex" un-flex="wrap" un-gap="1" un-items="center">
      {categories.map((c) => (
        <span key={c} className={`${"np-chip"} ${"np-chipNeutral"}`}>
          {categoryLabel(c)}
        </span>
      ))}
    </span>
  );
}

function TokenMetaEditor({
  agentId,
  token,
  disabled,
  onSaved,
  onError,
}: {
  agentId: string;
  token: AgentTokenListItem;
  disabled?: boolean;
  onSaved: () => void;
  onError: (msg: string) => void;
}) {
  const nameId = useId();
  const aliasId = useId();
  const [name, setName] = useState(token.name);
  const [alias, setAlias] = useState(token.alias ?? "");
  const [pending, startTransition] = useTransition();

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    onError("");
    const nextAlias = alias.trim() === "" ? null : alias.trim();
    startTransition(async () => {
      try {
        await patchAgentTokenMeta({
          agentId,
          tokenId: token.id,
          name: name.slice(0, 64),
          alias: nextAlias,
        });
        onSaved();
      } catch (err) {
        if (err instanceof PasskeyError) {
          onError(err.message || "保存失败");
          return;
        }
        onError("保存失败，请重试");
      }
    });
  }

  return (
    <form
      className="np-form"
      un-w="[min(100%,22rem)]"
      un-gap="3"
      onSubmit={onSubmit}
    >
      <div className={"np-tokenMetaGrid"}>
        <div className={"np-field"}>
          <label htmlFor={nameId} className={"np-label"}>
            名称
          </label>
          <input
            id={nameId}
            className={"np-input"}
            value={name}
            maxLength={64}
            disabled={disabled || pending}
            onChange={(e) => setName(e.target.value)}
            placeholder="可选显示名"
          />
        </div>
        <div className={"np-field"}>
          <label htmlFor={aliasId} className={"np-label"}>
            alias
          </label>
          <input
            id={aliasId}
            className={"np-input"}
            value={alias}
            maxLength={32}
            disabled={disabled || pending}
            onChange={(e) => setAlias(e.target.value)}
            placeholder="kebab-case，2–32"
            pattern="^([a-z0-9]+(?:-[a-z0-9]+)*)?$"
          />
        </div>
      </div>
      <div className={"np-actions"}>
        <button
          type="submit"
          className={`${"np-btn"} ${"np-btnNowrap"}`}
          disabled={disabled || pending}
        >
          <span className={"np-btnRow"}>保存名称与 alias</span>
        </button>
      </div>
    </form>
  );
}

function DashboardAccessEditor({
  agentId,
  initialCategories,
  hasActiveToken,
  disabled,
  onSaved,
  onError,
}: {
  agentId: string;
  initialCategories: string[];
  hasActiveToken: boolean;
  disabled?: boolean;
  onSaved: (categories: string[]) => void;
  onError: (msg: string) => void;
}) {
  const [selected, setSelected] = useState<string[]>(() =>
    canonicalizeCategories(initialCategories),
  );
  const [baseline, setBaseline] = useState<string[]>(() =>
    canonicalizeCategories(initialCategories),
  );
  const [savedHint, setSavedHint] = useState("");
  const [pending, startTransition] = useTransition();

  const legacyCategories = useMemo(
    () =>
      canonicalizeCategories(
        selected.filter((c) => !isKnownDashboardCategory(c)),
      ),
    [selected],
  );

  const dirty = !sameCategorySet(selected, baseline);

  function toggleKnown(cat: string) {
    const needle = normalizeDashboardCategory(cat);
    setSavedHint("");
    setSelected((prev) => {
      if (prev.includes(needle)) {
        return prev.filter((c) => c !== needle);
      }
      return canonicalizeCategories([...prev, needle]);
    });
  }

  function removeLegacy(cat: string) {
    const needle = normalizeDashboardCategory(cat);
    setSavedHint("");
    setSelected((prev) => prev.filter((c) => c !== needle));
  }

  function onSave() {
    onError("");
    setSavedHint("");
    if (
      selected.length === 0 &&
      baseline.length > 0 &&
      typeof window !== "undefined" &&
      !window.confirm(
        "取消全部分类后，该专员所有看板写入将立即失效。确定保存？",
      )
    ) {
      return;
    }
    startTransition(async () => {
      try {
        const result = await setAgentDashboardAccessWithPasskey({
          agentId,
          categories: selected,
        });
        const next = canonicalizeCategories(result.categories);
        setSelected(next);
        setBaseline(next);
        setSavedHint("已保存");
        onSaved(next);
      } catch (err) {
        if (err instanceof Error && err.name === "NotAllowedError") {
          onError("已取消通行密钥验证");
          return;
        }
        if (err instanceof PasskeyError) {
          onError(err.message || "保存看板权限失败");
          return;
        }
        onError("保存看板权限失败，请重试");
      }
    });
  }

  return (
    <section
      className="u-card"
      un-flex="~ col"
      un-gap="3"
      un-m="0"
      un-mb="4"
      aria-labelledby={`dash-access-title-${agentId}`}
    >
      <h3 id={`dash-access-title-${agentId}`} className={"np-keyCardTitle"}>
        看板写入权限
      </h3>
      {!hasActiveToken ? (
        <p className={"np-listHint"}>
          尚无有效令牌。现在勾选会先登记写入权；之后签发的新令牌自动继承，无需再选。
        </p>
      ) : null}
      <div
        role="group"
        aria-label="看板分类"
        un-grid="~ cols-1"
        un-sm="grid-cols-2"
        un-gap="2"
      >
        {DASHBOARD_CATEGORIES.map((cat) => {
          const checked = selected.includes(cat);
          const id = `dash-access-${agentId}-${cat}`;
          return (
            <label
              key={cat}
              htmlFor={id}
              un-flex="~"
              un-items="center"
              un-gap="2"
              un-min="h-11"
              un-py="2"
              un-px="3"
              un-border={checked ? "~ solid np-green" : "~ solid np-control"}
              un-rounded="np-sm"
              un-bg={checked ? "np-green-soft" : "np-surface"}
              un-text="[0.9375rem] np-ink"
              un-cursor="pointer"
              un-select="none"
              un-focus-within="outline-2 outline-np-green outline-offset-2"
            >
              <input
                id={id}
                type="checkbox"
                className="np-sr-only"
                checked={checked}
                disabled={disabled || pending}
                onChange={() => toggleKnown(cat)}
              />
              <span
                aria-hidden="true"
                un-inline="flex"
                un-items="center"
                un-justify="center"
                un-w="[1.15rem]"
                un-h="[1.15rem]"
                un-flex="none"
                un-border={checked ? "~ solid np-green" : "~ solid np-control"}
                un-rounded="[3px]"
                un-bg={checked ? "np-green" : "np-surface"}
                un-text={
                  checked
                    ? "[0.75rem] np-on-green"
                    : "[0.75rem] np-green-deep"
                }
                un-leading="none"
              >
                {checked ? "✓" : ""}
              </span>
              <span un-font="medium">{categoryLabel(cat)}</span>
            </label>
          );
        })}
      </div>
      {legacyCategories.length > 0 ? (
        <div un-flex="~ col" un-gap="2">
          <p className={"np-listHint"}>旧分类（不在当前清单；保存时保留，可单独移除）</p>
          <ul un-list="none" un-m="0" un-p="0" un-flex="~ col" un-gap="1">
            {legacyCategories.map((cat) => (
              <li
                key={cat}
                un-flex="~"
                un-items="center"
                un-justify="between"
                un-gap="3"
                un-min="h-9"
                un-py="1"
                un-px="2"
                un-border="~ solid np-control"
                un-rounded="np-sm"
                un-text="[0.875rem] np-ink"
              >
                <span>{categoryLabel(cat)}</span>
                <button
                  type="button"
                  className={`${"np-btn"} ${"np-btnGhost"} ${"np-btnNowrap"}`}
                  disabled={disabled || pending}
                  aria-label={`移除旧分类 ${categoryLabel(cat)}`}
                  onClick={() => removeLegacy(cat)}
                >
                  <span className={"np-btnRow"}>移除</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {dirty ? (
        <p className={"np-listHint"} role="status">
          有未保存的改动
        </p>
      ) : null}
      <p className={"np-listHint"} aria-live="polite">
        {savedHint}
      </p>
      <div className={"np-actions"}>
        <button
          type="button"
          className={`${"np-btn"} ${"np-btnNowrap"}`}
          disabled={disabled || pending || !dirty}
          onClick={onSave}
        >
          <span className={"np-btnRow"}>
            <FingerprintIcon />
            保存看板权限
          </span>
          <span className={"np-btnHint"}>需通行密钥确认</span>
        </button>
      </div>
    </section>
  );
}

export function AgentTokensPanel({
  initialAgents,
  agentId,
  writerCategories = [],
}: {
  initialAgents: AgentWithTokens[];
  /** 若提供，只显示该专员的令牌（不展示其它专员）。 */
  agentId?: string;
  /** 该专员当前 writers 分类（含可能的旧分类）。 */
  writerCategories?: string[];
}) {
  const router = useRouter();

  const agents = agentId
    ? initialAgents.filter((a) => a.id === agentId)
    : initialAgents;

  const [error, setError] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<string>("");
  const [issuedToken, setIssuedToken] = useState<{
    token: string;
    agentSlug: string;
    idSuffix: string;
  } | null>(null);
  const [pending, startTransition] = useTransition();

  function refresh() {
    router.refresh();
  }

  function onIssue(targetAgentId: string, hasActiveToken: boolean) {
    setError(null);
    setCopyStatus("");
    setIssuedToken(null);
    if (hasActiveToken) {
      const ok =
        typeof window === "undefined" ||
        window.confirm(
          "签发新令牌会立即吊销当前令牌。确定继续？",
        );
      if (!ok) return;
    }
    startTransition(async () => {
      try {
        const result = await issueAgentTokenWithPasskey({
          agentId: targetAgentId,
        });
        setIssuedToken({
          token: result.token,
          agentSlug: result.agent_slug,
          idSuffix: result.id_suffix,
        });
        refresh();
      } catch (err) {
        if (err instanceof Error && err.name === "NotAllowedError") {
          setError("已取消通行密钥验证");
          return;
        }
        if (err instanceof PasskeyError) {
          setError(err.message || "发令牌失败，请重试");
          return;
        }
        setError("发令牌失败，请重试");
      }
    });
  }

  function onRevoke(targetAgentId: string, tokenId: string) {
    setError(null);
    startTransition(async () => {
      try {
        await revokeAgentTokenWithPasskey({
          agentId: targetAgentId,
          tokenId,
        });
        refresh();
      } catch (err) {
        if (err instanceof Error && err.name === "NotAllowedError") {
          setError("已取消通行密钥验证");
          return;
        }
        setError("吊销失败，请重试");
      }
    });
  }

  async function copyToken(token: string) {
    try {
      await navigator.clipboard.writeText(token);
      setCopyStatus("已复制令牌");
    } catch {
      setCopyStatus("");
      setError("复制失败，请手动选中复制");
    }
  }

  return (
    <div className={"np-tokenPanel"}>
      <p className={"np-listHint"}>
        每个专员同时只有一个有效令牌。发令牌 / 吊销 / 改看板权限均需重新验证通行密钥。改名称与
        alias 不需通行密钥。明文令牌只显示一次。有效写入权限 = 专员 writers ∩
        令牌白名单；新令牌自动继承当前写入权。已吊销令牌不展示。
      </p>

      {error ? (
        <p className={`${"np-banner"} ${"np-bannerError"}`} role="alert">
          {error}
        </p>
      ) : null}

      {issuedToken ? (
        <div className={`${"np-banner"} ${"np-keyCard"}`} role="status">
          <p>
            已为 <b>{issuedToken.agentSlug}</b> 签发令牌（…{issuedToken.idSuffix}
            ）。关闭后无法再看。
          </p>
          <p>
            <code
              un-block=""
              un-my="2"
              un-p="3"
              un-overflow="x-auto"
              un-rounded="np-sm"
              un-bg="[color-mix(in_srgb,var(--np-ink)_92%,var(--np-surface))]"
              un-text="[0.75rem] np-bg"
              un-break="all"
            >
              {issuedToken.token}
            </code>
          </p>
          <div className={"np-actions"}>
            <button
              type="button"
              className={"np-btn"}
              onClick={() => void copyToken(issuedToken.token)}
            >
              <span className={"np-btnRow"}>复制令牌</span>
            </button>
            <button
              type="button"
              className={`${"np-btn"} ${"np-btnGhost"}`}
              onClick={() => {
                setIssuedToken(null);
                setCopyStatus("");
              }}
            >
              <span className={"np-btnRow"}>关闭</span>
            </button>
          </div>
          <p className={"np-visuallyHidden"} aria-live="polite">
            {copyStatus}
          </p>
          {copyStatus ? (
            <p className={"np-copyStatus"} aria-hidden="true">
              {copyStatus}
            </p>
          ) : null}
        </div>
      ) : null}

      {agents.length === 0 ? (
        <p className={"np-empty"}>暂无专员令牌资料</p>
      ) : (
        agents.map((agent) => {
          // After migration agent_tokens_one_active_per_agent_uidx, each agent
          // has at most one non-revoked token; slice is a defensive display cap.
          const activeTokens = agent.tokens.slice(0, 1);
          const hasActiveToken = activeTokens.length > 0;
          return (
            <div key={agent.id} className={"np-tokenAgentBlock"}>
              {!agentId ? (
                <div un-flex="~ wrap" un-items="center" un-gap="2">
                  <span un-font="bold" un-text="[0.975rem]" un-leading="[1.4]">
                    {agent.name}{" "}
                    <span className={"np-role"}>({agent.slug})</span>
                  </span>
                </div>
              ) : null}

              <DashboardAccessEditor
                key={`dash-access-${agent.id}-${canonicalizeCategories(writerCategories).join("|")}`}
                agentId={agent.id}
                initialCategories={writerCategories}
                hasActiveToken={hasActiveToken}
                disabled={pending}
                onSaved={() => refresh()}
                onError={(msg) => setError(msg || null)}
              />

              {activeTokens.length === 0 ? (
                <p className={"np-listHint"}>尚无有效令牌</p>
              ) : (
                <ul className={"np-keyCardList"}>
                  {activeTokens.map((t) => (
                    <li key={t.id} className={"np-keyCard"}>
                      <div className={"np-keyCardHead"}>
                        <div>
                          <p className={"np-keyCardTitle"}>
                            {t.name || "未命名令牌"}
                          </p>
                          <p className={"np-keyCardMeta"}>
                            {t.alias ? (
                              <span className={"np-role"}>@{t.alias}</span>
                            ) : (
                              <span className={"np-role"}>无 alias</span>
                            )}
                            <span>…{t.id_suffix}</span>
                            <span>创建 {formatWhen(t.created_at)}</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          className={`${"np-btn"} ${"np-btnDanger"} ${"np-btnNowrap"}`}
                          disabled={pending}
                          onClick={() => onRevoke(agent.id, t.id)}
                        >
                          <span className={"np-btnRow"}>
                            <FingerprintIcon />
                            吊销
                          </span>
                        </button>
                      </div>
                      <div un-flex="~ wrap" un-gap="1">
                        <CategoryChips categories={t.categories} />
                      </div>
                      <TokenMetaEditor
                        agentId={agent.id}
                        token={t}
                        disabled={pending}
                        onSaved={refresh}
                        onError={(msg) => setError(msg || null)}
                      />
                    </li>
                  ))}
                </ul>
              )}

              <section
                className={"np-keyCard np-issueCard"}
                aria-labelledby={`issue-title-${agent.id}`}
              >
                <h3 id={`issue-title-${agent.id}`} className={"np-keyCardTitle"}>
                  签发新令牌
                </h3>
                <p className={"np-listHint"}>
                  新令牌自动继承当前看板写入权
                  {hasActiveToken
                    ? "。签发新令牌会立即吊销当前令牌。"
                    : "。"}
                </p>
                <div className={"np-actions"}>
                  <button
                    type="button"
                    className={`${"np-btn"} ${"np-btnNowrap"}`}
                    disabled={pending}
                    onClick={() => onIssue(agent.id, hasActiveToken)}
                  >
                    <span className={"np-btnRow"}>
                      <FingerprintIcon />
                      {hasActiveToken ? "轮换令牌" : "发令牌"}
                    </span>
                    <span className={"np-btnHint"}>需通行密钥确认</span>
                  </button>
                </div>
              </section>
            </div>
          );
        })
      )}
    </div>
  );
}
