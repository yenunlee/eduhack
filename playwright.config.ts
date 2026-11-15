import {mkdtempSync} from "node:fs";import {tmpdir} from "node:os";import {join} from "node:path";
import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  use: {
    baseURL: "http://127.0.0.1:3115",
    viewport: { width: 1280, height: 900 },
    reducedMotion: "reduce",
    ...(process.env.EDUX_TEST_BROWSER === "chrome"
      ? { channel: "chrome" }
      : {}),
  },
  webServer: {
    command: "npm run build && npm run start -- --port 3115",
    url: "http://127.0.0.1:3115/tools",
    reuseExistingServer:false,
    env:{EDUX_DB:join(mkdtempSync(join(tmpdir(),"edux-e2e-")),"test.sqlite"),EDUX_HOSTED:"0"},
    timeout: 60000,
  },
});
