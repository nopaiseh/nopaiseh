/**
 * Offline fixture for Option A agent colours + M1 month calendar.
 * Static markup + real qingjian.css / globals tokens (no Next runtime).
 *
 * Usage: node scripts/render-agent-colour-fixture.mjs [out.html] [--css path]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

const outPath = resolve(
  root,
  process.argv.find((a) => a.endsWith(".html")) ??
    "tmp-agent-colour-fixture.html",
);
const cssArgIdx = process.argv.indexOf("--css");
const cssPath =
  cssArgIdx >= 0 && process.argv[cssArgIdx + 1]
    ? resolve(process.argv[cssArgIdx + 1])
    : resolve(root, "src/app/theme.css");

const globalsPath = resolve(root, "src/app/globals.css");
const themeCss = readFileSync(cssPath, "utf8");
const globals = readFileSync(globalsPath, "utf8");
const rootMatch = globals.match(/:root\s*\{[\s\S]*?\n\}/);
const darkMatch = globals.match(
  /@media \(prefers-color-scheme: dark\)\s*\{\s*:root\s*\{[\s\S]*?\n\s*\}\s*\}/,
);
const rootCss = rootMatch ? rootMatch[0] : "";
const darkCss = darkMatch ? darkMatch[0] : "";

const AGENTS = [
  { ag: "white", name: "沈清辞", seal: "辞", area: "秘书", slug: "shen-qingci" },
  { ag: "blue", name: "纪安澜", seal: "澜", area: "财务", slug: "ji-anlan" },
  { ag: "yellow", name: "陆云舒", seal: "舒", area: "日程", slug: "lu-yunshu" },
  { ag: "green", name: "白芷宁", seal: "宁", area: "健康", slug: "bai-zhining" },
  { ag: "red", name: "顾明昭", seal: "昭", area: "安全", slug: "gu-mingzhao" },
  { ag: "purple", name: "林星遥", seal: "遥", area: "情报", slug: "lin-xingyao" },
  { ag: "orange", name: "苏知微", seal: "微", area: "采购", slug: "su-zhiwei" },
  { ag: "pink", name: "叶疏影", seal: "影", area: "社交", slug: "ye-shuying" },
  { ag: "owner", name: "阁主", seal: "阁", area: "主人", slug: "owner" },
];

function sealCard(a) {
  return `<a class="np-sealCard" data-ag="${a.ag}" href="#${a.slug}">
  <span class="np-sealCardAccent" aria-hidden="true"></span>
  <span class="np-sealAvatarWrap">
    <span class="np-sealAvatar" aria-hidden="true">${a.seal}</span>
  </span>
  <h3 class="np-sealName">${a.name}</h3>
  <p class="np-sealRole">${a.area}</p>
  <p class="np-sealSlug">${a.slug}</p>
</a>`;
}

function boardCard(a, title) {
  return `<li class="np-boardGridItem">
  <a class="np-boardCard" data-ag="${a.ag}" href="#board-${a.ag}">
    <span class="np-boardCardAccent" aria-hidden="true"></span>
    <div class="np-boardCardTop">
      <h2 class="np-boardCardTitle">${title}</h2>
      <span class="np-boardCardOwner" title="${a.name}">
        <span class="np-boardCardSeal" aria-hidden="true">${a.seal}</span>
        <span class="np-sr-only">${a.name}</span>
      </span>
    </div>
    <p class="np-boardCardSummary">示例摘要 · 对比色条与印章</p>
  </a>
</li>`;
}

function monthChip(a, title) {
  return `<li>
  <span class="np-calMonthChip" data-ag="${a.ag}" title="${a.name}：${title}">
    <span aria-hidden="true">${a.seal}</span> ${title}
  </span>
</li>`;
}

function eventChip(a, title, meta) {
  return `<li>
  <article class="np-calEventChip" data-ag="${a.ag}">
    <span class="np-calEventSeal" aria-hidden="true">${a.seal}</span>
    <div class="np-calEventBody">
      <p class="np-calEventTitle"><span class="np-sr-only">${a.name}：</span>${title}</p>
      <p class="np-calEventMeta">${meta}</p>
    </div>
  </article>
</li>`;
}

const byAg = Object.fromEntries(AGENTS.map((a) => [a.ag, a]));

const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Agent colours + calendar fixture</title>
  <style>
${rootCss}
${darkCss}
* { box-sizing: border-box; }
body {
  margin: 0;
  background: var(--np-bg);
  color: var(--np-ink);
  font-family: var(--np-font-sans);
  line-height: 1.5;
}
.np-wrap { max-width: 1120px; margin: 0 auto; padding: 1.25rem 1.25rem 3rem; width: 100%; }
.fixture-section { margin: 0 0 2rem; }
.fixture-section > h2 {
  margin: 0 0 0.75rem;
  font-family: var(--np-font-display);
  font-size: 1.15rem;
}
.np-sealGrid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr));
  gap: 0.75rem;
}
.np-boardGrid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr)); gap: 0.75rem; }
${themeCss}
  </style>
</head>
<body>
  <div class="np-app">
    <main class="np-wrap">
      <section class="fixture-section" data-testid="seals">
        <h2>专员印章</h2>
        <div class="np-sealGrid">${AGENTS.map(sealCard).join("\n")}</div>
      </section>

      <section class="fixture-section" data-testid="boards">
        <h2>看板色条</h2>
        <ul class="np-boardGrid">
          ${boardCard(byAg.white, "出行")}
          ${boardCard(byAg.blue, "公积金")}
          ${boardCard(byAg.yellow, "日程")}
          ${boardCard(byAg.green, "健康")}
          ${boardCard(byAg.orange, "采购")}
          ${boardCard(byAg.pink, "社交")}
          ${boardCard(byAg.owner, "阁务")}
        </ul>
      </section>

      <section class="fixture-section" data-testid="home-cal">
        <section class="np-homeCal" aria-labelledby="home-cal-title">
          <header class="np-homeCalHead">
            <h2 id="home-cal-title" class="np-homeCalTitle">本周日程</h2>
            <a href="#month" class="np-homeCalMonthLink">月历 ›</a>
          </header>
          <ol class="np-homeCalStrip" aria-label="本周日期">
            ${["一", "二", "三", "四", "五", "六", "日"]
              .map(
                (d, i) => `<li>
              <div class="np-homeCalDay${i === 4 ? " np-homeCalDayToday" : ""}"${i === 4 ? ' aria-current="date"' : ""}>
                <span class="np-homeCalDow" aria-hidden="true">${d}</span>
                <span class="np-homeCalDom">${i + 1}</span>
              </div>
            </li>`,
              )
              .join("")}
          </ol>
          <div class="np-homeCalAgenda">
            <h3 class="np-homeCalAgendaTitle">今日</h3>
            <ul class="np-homeCalList">
              ${eventChip(byAg.white, "清辞周报整理", "10:00–11:00")}
              ${eventChip(byAg.owner, "阁主例会", "17:00–18:00")}
            </ul>
          </div>
        </section>
      </section>

      <section class="fixture-section" data-testid="month-cal" id="month">
        <div class="np-calMonth">
          <header class="np-pageTitleRow"><h1>2026年12月</h1></header>
          <div class="np-calMonthGrid" role="grid" aria-label="2026年12月 月历">
            <div class="np-calMonthDow" role="row">
              ${["一", "二", "三", "四", "五", "六", "日"]
                .map((d) => `<div role="columnheader" class="np-calMonthDowCell">${d}</div>`)
                .join("")}
            </div>
            <div class="np-calMonthBody" role="rowgroup">
              <div class="np-calMonthWeek" role="row">
                ${[1, 2, 3, 4, 5, 6, 7]
                  .map((dom) => {
                    const chips =
                      dom === 5
                        ? monthChip(byAg.white, "清辞周报整理") +
                          monthChip(byAg.blue, "安澜对账") +
                          monthChip(byAg.owner, "阁主例会")
                        : dom === 8
                          ? monthChip(byAg.yellow, "云舒行程同步")
                          : dom === 3
                            ? monthChip(byAg.orange, "知微采购清单") +
                              monthChip(byAg.pink, "疏影社交跟进") +
                              monthChip(byAg.green, "芷宁体检提醒")
                            : "";
                    return `<div role="gridcell" class="np-calMonthCell${dom === 5 ? " np-calMonthCellToday" : ""}">
                      <span class="np-calMonthCellDom">${dom}</span>
                      <ul class="np-calMonthCellEvents">${chips}</ul>
                    </div>`;
                  })
                  .join("")}
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  </div>
</body>
</html>
`;

writeFileSync(outPath, html);
console.error(`wrote ${outPath} (${html.length} bytes, css=${cssPath})`);
