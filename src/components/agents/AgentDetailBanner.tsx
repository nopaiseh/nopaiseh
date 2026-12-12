"use client";

import { useState } from "react";
import { agentAgAttr } from "@/lib/agent-role-style";
import { AgentSealAvatar } from "./AgentSealAvatar";

export function AgentDetailBanner({
  agent,
}: {
  agent: {
    id: string;
    name: string;
    area: string;
    slug: string;
    bot_id: string | null;
    archived_at: string | null;
    sort_order: number | null;
  };
}) {
  const ag = agentAgAttr(agent.slug);
  const bot = agent.bot_id ?? "";
  const truncated =
    bot.length > 12 ? `${bot.slice(0, 8)}…${bot.slice(-4)}` : bot || "—";
  const [copyStatus, setCopyStatus] = useState("");

  async function copyBot() {
    if (!agent.bot_id) return;
    try {
      await navigator.clipboard.writeText(agent.bot_id);
      setCopyStatus("已复制 bot_id");
    } catch {
      setCopyStatus("复制失败");
    }
  }

  return (
    <header className={"np-agentBanner"} data-ag={ag || undefined}>
      <AgentSealAvatar
        name={agent.name}
        sortOrder={agent.sort_order}
        large
      />
      <div className={"np-agentBannerText"}>
        <h1 className={"np-agentBannerName"}>{agent.name}</h1>
        <p className={"np-agentBannerRole"}>{agent.area || "未设领域"}</p>
        <p className={"np-agentBannerMeta"}>
          <span>{agent.slug}</span>
          {agent.archived_at ? (
            <span className={"np-chip np-chipWarn"}>已归档</span>
          ) : null}
        </p>
        <p className={"np-agentBannerBot"}>
          <span un-mr="1" un-text="np-muted">
            bot
          </span>
          <code title={agent.bot_id ?? undefined}>{truncated}</code>
          {agent.bot_id ? (
            <button
              type="button"
              className={`${"np-btn"} ${"np-btnGhost"} ${"np-btnCompact"} ${"np-btnNowrap"}`}
              onClick={() => void copyBot()}
            >
              <span className={"np-btnRow"}>复制</span>
            </button>
          ) : null}
        </p>
        <p className={"np-visuallyHidden"} aria-live="polite">
          {copyStatus}
        </p>
      </div>
    </header>
  );
}
