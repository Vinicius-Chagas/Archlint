import { findRoot, loadConfig } from "../config/load.js";
import { formatJson } from "../report/json.js";
import { formatText } from "../report/text.js";
import { ExitCode, type Format, type Violation } from "../types.js";
import { listAllFiles, listChangedFiles, resolveTargets } from "./files.js";

export interface CheckOptions {
  cwd: string;
  paths: readonly string[];
  all: boolean;
  format: Format;
}

const byLocation = (a: Violation, b: Violation) =>
  a.file.localeCompare(b.file) || (a.line ?? 0) - (b.line ?? 0) || a.rule.localeCompare(b.rule);

export async function check({ cwd, paths, all, format }: CheckOptions): Promise<ExitCode> {
  const root = findRoot(cwd);
  const config = loadConfig(root);

  const files =
    paths.length > 0 ? resolveTargets(root, cwd, paths) : all ? listAllFiles(root) : listChangedFiles(root);

  const violations: Violation[] = [];
  if (config.bans.length > 0) {
    // import dinâmico: cada comando só carrega as engines que usa (ADR 0002)
    const { astgrep } = await import("../engines/astgrep.js");
    violations.push(...(await astgrep.run({ root, files, config: config.bans })));
  }
  violations.sort(byLocation);

  const result = { files: files.length, violations };
  process.stdout.write(`${format === "json" ? formatJson(result) : formatText(result)}\n`);

  return violations.some((v) => v.severity === "error") ? ExitCode.Violations : ExitCode.Ok;
}
