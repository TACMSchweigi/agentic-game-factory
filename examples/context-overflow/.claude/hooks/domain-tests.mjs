// PostToolUse hook: runs domain/'s unit tests after an edit there; a failure goes back to the agent (exit 2, stderr).
import { spawnSync } from "node:child_process";

const root = String(process.env.CLAUDE_PROJECT_DIR).replaceAll("\\", "/").replace(/\/$/, "");
const input = JSON.parse(await new Response(process.stdin).text());
const file = String(input.tool_input?.file_path ?? "").replaceAll("\\", "/");
// Windows paths can differ in the drive letter's case.
const domain = `${root}/examples/context-overflow/domain/`.toLowerCase();
if (!file.toLowerCase().startsWith(domain) || !/^[^/]+\.ts$/.test(file.slice(domain.length))) process.exit(0);

// Below the hook's own 120 s timeout, so a hung run is reported here, not killed with its workers left running.
const run = spawnSync(process.execPath, ["run", "test", "examples/context-overflow/domain"], {
  cwd: root,
  encoding: "utf8",
  timeout: 100_000,
});
if (run.status === 0) process.exit(0);
const output = run.error ? String(run.error) : `${run.stdout ?? ""}${run.stderr ?? ""}`;
process.stderr.write(`domain/ unit tests failed after editing ${file}:\n${output.slice(-4000)}`);
process.exit(2);
