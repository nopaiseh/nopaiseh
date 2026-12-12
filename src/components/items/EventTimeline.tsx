import type { ItemEventPublic } from "@/lib/types";
import { formatShortDate } from "@/lib/ui/format";
import { ACTION_LABELS } from "@/lib/ui/labels";

export function EventTimeline({
  events,
  agentNameById,
  optionLabelByKey,
}: {
  events: ItemEventPublic[];
  agentNameById: Map<string, string>;
  optionLabelByKey: Map<string, string>;
}) {
  if (events.length === 0) {
    return (
      <div>
        <h3 un-m="0" un-mb="3" un-text="[0.9rem] np-muted">
          事件流水
        </h3>
        <p className="np-empty">暂无事件</p>
      </div>
    );
  }

  return (
    <div>
      <h3 un-m="0" un-mb="3" un-text="[0.9rem] np-muted">
        事件流水
      </h3>
      <ol className="np-timeline">
        {events.map((ev) => {
          const who =
            ev.actor_type === "user"
              ? "本人"
              : ev.agent_id
                ? (agentNameById.get(ev.agent_id) ?? "专员")
                : "专员";
          const option =
            ev.option_key != null
              ? optionLabelByKey.get(ev.option_key) ?? ev.option_key
              : null;
          const extra =
            ev.action === "reply" && ev.reply_text
              ? ev.reply_text
              : option
                ? `选项「${option}」`
                : "";
          return (
            <li key={ev.id}>
              <span un-mr="2" un-text="np-muted">
                {formatShortDate(ev.created_at)}
              </span>
              <span un-mr="1" un-font="bold" un-text="np-ink">
                {ACTION_LABELS[ev.action] ?? ev.action}
              </span>
              {who}
              {extra ? ` · ${extra}` : ""}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
