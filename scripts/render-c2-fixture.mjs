/**
 * Offline C2 screenshot fixture: SSR DashboardView / CpfSection into static HTML.
 * Usage: node --import tsx scripts/render-c2-fixture.mjs [12m|all] [out.html]
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

const range = process.argv[2] === "all" ? "all" : "12m";
const outPath = process.argv[3]
  ? resolve(process.argv[3])
  : resolve(root, `tmp-c2-${range}.html`);

const { DashboardView } = await import(
  "../src/components/dashboard/DashboardView.tsx"
);
const { SAMPLE_DASHBOARD } = await import(
  "../src/components/dashboard/fixtures/index.ts"
);
const { CpfSection } = await import(
  "../src/components/dashboard/cpf/CpfSection.tsx"
);
const { parseCpfModel } = await import(
  "../src/components/dashboard/cpf/parseCpfModel.ts"
);

const cssPath = resolve(root, "src/app/theme.css");
const globalsPath = resolve(root, "src/app/globals.css");
const themeCss = readFileSync(cssPath, "utf8");
const globals = readFileSync(globalsPath, "utf8");
const rootMatch = globals.match(/:root\s*\{[\s\S]*?\n\}/);
const rootCss = rootMatch ? rootMatch[0] : "";

const cpfSec = SAMPLE_DASHBOARD.sections.find((s) => s.category === "cpf");
const sampleModel = cpfSec
  ? parseCpfModel(cpfSec, SAMPLE_DASHBOARD.headline)
  : null;

const body =
  range === "all" && sampleModel
    ? renderToStaticMarkup(
        createElement(
          "div",
          { className: "np-dash" },
          createElement(
            "div",
            { className: "banner", role: "note" },
            createElement("b", null, "示例数据"),
            "此页所有数字、日期均为设计稿占位，不是真实数据。",
          ),
          createElement(CpfSection, {
            model: sampleModel,
            sampleMode: true,
            trendRange: "all",
          }),
        ),
      )
    : renderToStaticMarkup(
        createElement(DashboardView, {
          data: SAMPLE_DASHBOARD,
          sampleMode: true,
        }),
      );

const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>C2 CPF ${range}</title>
  <style>
${rootCss}
* { box-sizing: border-box; }
body {
  margin: 0;
  background: var(--np-bg);
  color: var(--np-ink);
  font-family: var(--np-font-sans);
  line-height: 1.5;
}
.np-wrap { max-width: 1120px; margin: 0 auto; padding: 1.25rem 1.25rem 3rem; width: 100%; }
.np-app { min-height: 100dvh; background: var(--np-bg); }
${themeCss}
  </style>
</head>
<body>
  <div class="np-app"><main class="np-wrap">${body}</main></div>
</body>
</html>
`;

writeFileSync(outPath, html);
console.error(`wrote ${outPath} (${html.length} bytes, range=${range})`);
