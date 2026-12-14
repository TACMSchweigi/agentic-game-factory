import { accessSync, constants, statSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { Browser, computeExecutablePath, detectBrowserPlatform } from "@puppeteer/browsers";

function cachedChrome() {
  const platform = detectBrowserPlatform();
  if (!platform) return "";
  const executable = computeExecutablePath({
    browser: Browser.CHROME,
    buildId: "159.0.8154.59",
    cacheDir: resolve(process.env.PUPPETEER_CACHE_DIR ?? join(homedir(), ".cache", "puppeteer")),
    platform,
  });
  try {
    accessSync(executable, constants.X_OK);
    return statSync(executable).isFile() ? executable : "";
  } catch {
    return "";
  }
}

process.stdout.write(cachedChrome());
