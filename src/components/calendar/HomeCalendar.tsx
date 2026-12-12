import Link from "next/link";
import {
  agentAgAttr,
  agentSealChar,
  OWNER_SEAL_CHAR,
  ownerAgAttr,
} from "@/lib/agent-role-style";
import type { CalendarEventPublic } from "@/lib/calendar/types";
import {
  eventTouchesLocalDay,
  formatEventTimeLabel,
  formatYmd,
  weekRangeContaining,
} from "@/lib/calendar/time";
import { CalendarEventEditor } from "./CalendarEventEditor";

const WEEKDAY_SHORT = ["一", "二", "三", "四", "五", "六", "日"] as const;

function dayNum(ymd: string): string {
  const d = ymd.split("-")[2] ?? "";
  return String(Number(d));
}

function eventChipProps(ev: CalendarEventPublic): {
  ag: string;
  seal: string;
  name: string;
} {
  if (!ev.agent_id || ev.actor_type === "user") {
    return { ag: ownerAgAttr(), seal: OWNER_SEAL_CHAR, name: "阁主" };
  }
  const slug = ev.agent_slug ?? "";
  const name = (ev.agent_name ?? slug) || "专员";
  return {
    ag: agentAgAttr(slug),
    seal: agentSealChar(name),
    name,
  };
}

export function HomeCalendar({
  events,
  now = new Date(),
  loadError = false,
}: {
  events: CalendarEventPublic[];
  now?: Date;
  loadError?: boolean;
}) {
  const week = weekRangeContaining(now);
  const todayYmd = formatYmd(now);
  const todayEvents = events
    .filter((e) =>
      eventTouchesLocalDay(e.starts_at, e.ends_at, e.all_day, todayYmd),
    )
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));

  const upcoming = events
    .filter((e) => e.starts_at >= now.toISOString())
    .filter((e) => !todayEvents.some((t) => t.id === e.id))
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
    .slice(0, 3);

  return (
    <section className={"np-homeCal"} aria-labelledby="home-cal-title">
      <header className={"np-homeCalHead"}>
        <h2 id="home-cal-title" className={"np-homeCalTitle"}>
          本周日程
        </h2>
        <Link href="/calendar" className={"np-homeCalMonthLink"}>
          月历 ›
        </Link>
      </header>

      {loadError ? (
        <p className={"np-homeCalEmpty"} role="alert">
          日程暂时无法加载，看板仍可使用。
        </p>
      ) : null}

      <ol className={"np-homeCalStrip"} aria-label="本周日期">        {week.days.map((ymd, i) => {
          const isToday = ymd === todayYmd;
          const count = events.filter((e) =>
            eventTouchesLocalDay(e.starts_at, e.ends_at, e.all_day, ymd),
          ).length;
          return (
            <li key={ymd}>
              <div
                className={
                  isToday
                    ? `${"np-homeCalDay"} ${"np-homeCalDayToday"}`
                    : "np-homeCalDay"
                }
                aria-current={isToday ? "date" : undefined}
              >
                <span className={"np-homeCalDow"} aria-hidden="true">
                  {WEEKDAY_SHORT[i]}
                </span>
                <span className={"np-homeCalDom"}>{dayNum(ymd)}</span>
                <span className={"np-sr-only"}>
                  {ymd}
                  {isToday ? "，今天" : ""}
                  {count > 0 ? `，${count} 项` : ""}
                </span>
                {count > 0 ? (
                  <span className={"np-homeCalDot"} aria-hidden="true" />
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>

      <div className={"np-homeCalAgenda"}>
        <h3 className={"np-homeCalAgendaTitle"}>今日</h3>
        {loadError ? (
          <p className={"np-homeCalEmpty"} role="status">
            —
          </p>
        ) : todayEvents.length === 0 ? (
          <p className={"np-homeCalEmpty"} role="status">
            今天没有日程
          </p>
        ) : (
          <ul className={"np-homeCalList"}>
            {todayEvents.map((ev) => {
              const chip = eventChipProps(ev);
              return (
                <li key={ev.id}>
                  <article
                    className={"np-calEventChip"}
                    data-ag={chip.ag || undefined}
                  >
                    <span
                      className={"np-calEventSeal"}
                      aria-hidden="true"
                    >
                      {chip.seal}
                    </span>
                    <div className={"np-calEventBody"}>
                      <p className={"np-calEventTitle"}>
                        <span className={"np-sr-only"}>{chip.name}：</span>
                        {ev.title}
                      </p>
                      <p className={"np-calEventMeta"}>
                        {formatEventTimeLabel(
                          ev.starts_at,
                          ev.ends_at,
                          ev.all_day,
                        )}
                      </p>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className={"np-homeCalUpcoming np-homeCalUpcomingMobile"}>
        <h3 className={"np-homeCalAgendaTitle"}>接下来</h3>
        {upcoming.length === 0 ? (
          <p className={"np-homeCalEmpty"} role="status">
            暂无后续日程
          </p>
        ) : (
          <ul className={"np-homeCalList"}>
            {upcoming.map((ev) => {
              const chip = eventChipProps(ev);
              return (
                <li key={ev.id}>
                  <article
                    className={"np-calEventChip"}
                    data-ag={chip.ag || undefined}
                  >
                    <span
                      className={"np-calEventSeal"}
                      aria-hidden="true"
                    >
                      {chip.seal}
                    </span>
                    <div className={"np-calEventBody"}>
                      <p className={"np-calEventTitle"}>
                        <span className={"np-sr-only"}>{chip.name}：</span>
                        {ev.title}
                      </p>
                      <p className={"np-calEventMeta"}>
                        {formatYmd(new Date(ev.starts_at))} ·{" "}
                        {formatEventTimeLabel(
                          ev.starts_at,
                          ev.ends_at,
                          ev.all_day,
                        )}
                      </p>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <CalendarEventEditor />
    </section>
  );
}
