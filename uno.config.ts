import {
  defineConfig,
  presetAttributify,
  presetWind4,
} from "unocss";

export default defineConfig({
  // @unocss/postcss 只认这里的 content（不读 postcss.config 里的 content 选项）。
  content: {
    filesystem: ["./src/app/**/*.tsx", "./src/components/**/*.tsx"],
  },
  theme: {
    font: {
      // 与 src/app/globals.css 的 --qj-font-sans 保持一致（Wind4 reset 的 html 字体取 --font-sans）
      sans: "var(--qj-font-sans)",
    },
  },
  presets: [
    // reset 保持开启：与 Tailwind v4 Preflight 逐条对拍一致（见 BATCH0-SPEC §3）
    presetWind4({ preflights: { reset: true } }),
    presetAttributify({ prefix: "un-", prefixedOnly: true }),
  ],
  blocklist: [
    // 手写类 .b（BankLedgerPanel）与 Uno 简写 b=border-width 撞名
    "b",
    // prefixedOnly 下仍会把源码里的 foo="" 误当空值属性，统一屏蔽非 un- 的
    /^\[(?!un-)[^\]]*=""\]$/,
  ],
  // reset/theme/properties 放进 CSS @layer（与 Tailwind v4 同语义，手写未分层样式永远压过 reset）；
  // 工具类/属性规则不分层，与 bingetrack 一致（后出现者胜，晚于 qingjian.css）。
  outputToCssLayers: {
    cssLayerName: (layer) => (layer === "default" || layer === "shortcuts" ? null : layer),
  },
});
