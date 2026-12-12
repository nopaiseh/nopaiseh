import { connection } from "next/server";
import { AppShell } from "@/components/layout/AppShell";
import { AgentSealCard } from "@/components/agents/AgentSealCard";
import {
  AGENTS_PAGE_TITLE_ID,
  ArchivedAgentsSheet,
} from "@/components/agents/ArchivedAgentsSheet";
import { CreateAgentForm } from "@/components/agents/CreateAgentForm";
import { listArchivedAgents, loadSisterCards } from "@/lib/read";
import { loadShellData, withUiReadGuard } from "@/lib/ui/page-helpers";

export const instant = false;

export default async function AgentsPage() {
  await connection();
  return withUiReadGuard(async () => {
    const [{ siteName, counts }, agents, archived] = await Promise.all([
      loadShellData(),
      loadSisterCards(),
      listArchivedAgents(),
    ]);

    return (
      <AppShell active="agents" counts={counts} siteName={siteName}>
        <div className={"np-pageTitleRow"}>
          <h1 id={AGENTS_PAGE_TITLE_ID} tabIndex={-1}>
            专员
          </h1>
          <ArchivedAgentsSheet agents={archived} />
        </div>
        {agents.length === 0 ? (
          <p className={"np-empty"}>暂无专员资料</p>
        ) : (
          <div className={"np-agentsGrid np-sealGrid"}>
            {agents.map((card) => (
              <AgentSealCard key={card.agent.id} card={card} />
            ))}
          </div>
        )}
        <CreateAgentForm collapsible />
      </AppShell>
    );
  });
}
