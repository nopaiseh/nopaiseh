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
      // 与 src/app/globals.css 的 --np-font-sans / --np-font-display 保持一致
      sans: "var(--np-font-sans)",
      display: "var(--np-font-display)",
    },
    colors: {
      // N6：全部引用 var(--np-*)，暗色模式由 prefers-color-scheme 自动切换
      np: {
        bg: "var(--np-bg)",
        "bg-soft": "var(--np-bg-soft)",
        surface: "var(--np-surface)",
        ink: "var(--np-ink)",
        muted: "var(--np-ink-muted)",
        line: "var(--np-line)",
        control: "var(--np-control-border)",
        green: "var(--np-green)",
        "green-deep": "var(--np-green-deep)",
        "green-soft": "var(--np-green-soft)",
        "green-mid": "var(--np-green-mid)",
        "on-green": "var(--np-on-green)",
        "warn-bg": "var(--np-warn-bg)",
        "warn-ink": "var(--np-warn-ink)",
        danger: "var(--np-danger)",
        "danger-border": "var(--np-danger-border)",
        "danger-bg": "var(--np-danger-bg)",
        "list-bg": "var(--np-list-bg)",
        overlay: "var(--np-overlay-bg)",
      },
    },
    radius: {
      np: "var(--np-radius)",
      "np-sm": "var(--np-radius-sm)",
    },
    shadow: {
      np: "var(--np-shadow)",
      "np-sheet": "var(--np-shadow-sheet)",
      "np-menu": "var(--np-shadow-menu)",
    },
  },
  extendTheme: (theme: { breakpoint?: Record<string, string> }) => {
    theme.breakpoint = {
      ...theme.breakpoint,
      xs: "421px",
      sm720: "720px",
      nav: "900px",
    };
  },
  shortcuts: {
    // 语义化组合快捷类（u-* 前缀，避免与现有 np-*/k-* 手写类撞名）
    "u-surface": "bg-np-surface border border-solid border-np-line rounded-np shadow-np",
    "u-card": "u-surface p-4",
    "u-card-sm": "bg-np-surface border border-solid border-np-line rounded-np-sm p-3 shadow-np",
    "u-stack": "flex flex-col gap-3",
    "u-row": "flex items-center gap-2",
    "u-row-between": "flex items-center justify-between gap-3",
    "u-muted": "text-np-muted text-sm",
    "u-panel-title": "m-0 text-[1.05rem] font-bold",
    "u-note": "m-0 mt-0.5 text-np-muted text-[0.875rem] leading-[1.55]",
    "u-meta": "m-0 mt-1 text-np-muted text-[0.8125rem]",
    "u-btn-primary":
      "appearance-none inline-flex items-center justify-center gap-2 min-h-11 px-5 py-3 border-0 rounded-np-sm bg-np-green text-np-on-green text-[0.975rem] font-semibold cursor-pointer hover:bg-np-green-deep disabled:opacity-65 disabled:cursor-not-allowed",
    "u-btn-outline":
      "appearance-none inline-flex items-center justify-center gap-2 min-h-11 px-5 py-3 border border-solid border-np-green rounded-np-sm bg-np-surface text-np-green-deep text-[0.975rem] font-semibold cursor-pointer hover:bg-np-green-soft disabled:opacity-65 disabled:cursor-not-allowed",
    "u-overlay":
      "fixed inset-0 z-40 bg-np-overlay flex items-end justify-center p-0 box-border sm:items-center sm:p-4",
    "u-sheet":
      "w-[min(100%,420px)] max-h-[min(100dvh,100%)] overflow-y-auto overscroll-contain bg-np-surface rounded-t-[16px] pt-3 px-5 pb-5 shadow-np-sheet animate-[sheetIn_180ms_ease-out] box-border sm:rounded-[16px] sm:w-[min(100%-2rem,420px)] sm:max-h-[min(90dvh,100dvh-2rem)]",
    "u-handle": "w-10 h-[0.28rem] rounded-full bg-np-line mt-1 mx-auto mb-3",
    "u-sheet-title": "m-0 mb-3 font-display text-[1.2rem]",
    "u-what": "m-0 mb-1 text-np-muted text-[0.9rem]",
    "u-need": "flex items-center gap-2 mt-3 mb-1 text-np-ink text-[0.875rem]",
    "u-fp-mark":
      "flex items-center justify-center w-22 h-22 mt-3 mx-auto mb-4 rounded-full border border-solid border-np-line text-np-green bg-np-green-soft",
  },
  presets: [
    // reset 保持开启：与 Tailwind v4 Preflight 逐条对拍一致；dark: "media" 跟随系统 prefers-color-scheme
    presetWind4({ dark: "media", preflights: { reset: true } }),
    presetAttributify({ prefix: "un-", prefixedOnly: true }),
  ],
  blocklist: [
    // prefixedOnly 下仍会把源码里的 foo="" 误当空值属性，统一屏蔽非 un- 的
    /^\[(?!un-)[^\]]*=""\]$/,
  ],
  // reset/theme/properties 放进 CSS @layer（与 Tailwind v4 同语义，手写未分层样式永远压过 reset）；
  // 工具类/属性规则不分层，与 bingetrack 一致（后出现者胜，晚于 theme.css）。
  outputToCssLayers: {
    cssLayerName: (layer) => (layer === "default" || layer === "shortcuts" ? null : layer),
  },
});
