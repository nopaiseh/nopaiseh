import fs from "node:fs";
import { createGenerator } from "unocss";
import { describe, expect, it } from "vitest";
import config from "../../uno.config";

describe("uno × 手写 CSS 类名撞名守卫", () => {
  it("没有任何手写类名会被 UnoCSS 规则命中", async () => {
    const css =
      fs.readFileSync("src/components/qingjian/qingjian.css", "utf8") +
      fs.readFileSync("src/app/globals.css", "utf8");
    const names = [...new Set([...css.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1]!))];
    const uno = await createGenerator(config);
    const hits: string[] = [];
    for (const n of names) {
      const r = await uno.generate(n, { preflights: false, safelist: false });
      if (r.matched.size > 0) hits.push(n);
    }
    expect(hits).toEqual([]);
  });
});
