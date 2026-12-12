import { connection } from "next/server";
import { AppShell } from "@/components/layout/AppShell";
import { ItemList } from "@/components/items/ItemList";
import { loadItemsByKind } from "@/lib/read";
import { loadShellData, withUiReadGuard } from "@/lib/ui/page-helpers";

export const instant = false;

export default async function TodoPage() {
  await connection();
  return withUiReadGuard(async () => {
    const [{ siteName, counts }, items] = await Promise.all([
      loadShellData(),
      loadItemsByKind("todo", "open"),
    ]);

    return (
      <AppShell active="todo" counts={counts} siteName={siteName}>
        <div className={"np-pageTitleRow"}>
          <h1>待办</h1>
        </div>
        <ItemList items={items} emptyText="没有待办事项" />
      </AppShell>
    );
  });
}
