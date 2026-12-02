// PostToolUse hook: run Prettier on the file Claude just wrote/edited.
// Reads the hook payload (JSON) from stdin. Never fails the tool call.
// Calls Prettier's bin through Node directly (no shell), so paths with spaces are safe.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const FORMATTABLE = /\.(tsx?|jsx?|mjs|cjs|mts|css|json|md)$/i;
const projectDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const prettierBin = join(projectDir, "node_modules", "prettier", "bin", "prettier.cjs");

let input = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => (input += chunk));
process.stdin.on("end", () => {
  try {
    const filePath = JSON.parse(input)?.tool_input?.file_path;
    if (!filePath || !FORMATTABLE.test(filePath) || filePath.includes("node_modules")) return;
    if (!existsSync(prettierBin)) return;
    execFileSync(process.execPath, [prettierBin, "--write", "--log-level", "warn", filePath], {
      cwd: projectDir,
      stdio: "ignore",
    });
  } catch {
    // Formatting is best-effort; ignore failures.
  }
});
