import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { delimiter, dirname, join, resolve } from "node:path";
import { Browser, computeExecutablePath } from "@puppeteer/browsers";

function renderBrowser(dir, overrides = {}) {
  const result = spawnSync("sh", ["scripts/render.sh", "trailer", "--end=0.5"], {
    encoding: "utf8",
    env: {
      ...process.env,
      PATH: `${dir}${delimiter}${process.env.PATH}`,
      PUPPETEER_CACHE_DIR: join(dir, "cache"),
      HYPERFRAMES_BROWSER_PATH: "",
      PRODUCER_HEADLESS_SHELL_PATH: "",
      PUPPETEER_EXECUTABLE_PATH: "",
      ...overrides,
    },
  });
  if (result.status !== 0) throw new Error(result.error?.message ?? result.stderr);
  return result.stdout.trimEnd().split("\n");
}

function cachedChrome(dir, buildId) {
  const executable = computeExecutablePath({
    browser: Browser.CHROME,
    buildId,
    cacheDir: join(dir, "cache"),
  });
  mkdirSync(dirname(executable), { recursive: true });
  writeFileSync(executable, "", { mode: 0o755 });
  return executable;
}

test("studio renders select only cached Chrome for Testing 159 unless the caller overrides it", () => {
  const dir = mkdtempSync(resolve("node_modules/bench-chrome-studio-config-"));
  try {
    writeFileSync(
      join(dir, "hyperframes"),
      '#!/bin/sh\nprintf "%s\\n" "$*" "${HYPERFRAMES_BROWSER_PATH:-unset}"\n',
      { mode: 0o755 },
    );
    const args = "render trailer --end=0.5";
    cachedChrome(dir, "158.0.8127.88");
    const absent = renderBrowser(dir);
    const cached = cachedChrome(dir, "159.0.8154.59");
    expect(renderBrowser(dir)).toEqual([args, cached]);
    expect(renderBrowser(dir, { HYPERFRAMES_BROWSER_PATH: "an explicit path" })).toEqual([
      args,
      "an explicit path",
    ]);
    expect(renderBrowser(dir, { PUPPETEER_EXECUTABLE_PATH: "an explicit alias" })).toEqual([args, "unset"]);
    expect(absent).toEqual([args, "unset"]);
  } finally {
    rmSync(dir, { recursive: true });
  }
});
