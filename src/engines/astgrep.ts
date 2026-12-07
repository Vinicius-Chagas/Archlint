import { readFile } from "node:fs/promises";
import { extname, join, matchesGlob } from "node:path";
import { Lang, parse, type NapiConfig } from "@ast-grep/napi";
import type { Ban } from "../config/schema.js";
import type { Engine, Violation } from "../types.js";

// Conhecimento específico de TS/JS fica aqui, não no núcleo (ADR 0003).
const LANG_BY_EXT: Record<string, Lang> = {
  ".ts": Lang.TypeScript,
  ".mts": Lang.TypeScript,
  ".cts": Lang.TypeScript,
  ".tsx": Lang.Tsx,
  ".js": Lang.JavaScript,
  ".mjs": Lang.JavaScript,
  ".cjs": Lang.JavaScript,
  ".jsx": Lang.JavaScript,
};

const MAX_SNIPPET = 80;

function toMatcher(ban: Ban): NapiConfig {
  if (ban.kind === "comment") return { rule: { kind: "comment", regex: ban.regex } };
  return { rule: { pattern: ban.pattern }, constraints: ban.where };
}

function appliesTo(ban: Ban, file: string): boolean {
  return ban.paths.length === 0 || ban.paths.some((glob) => matchesGlob(file, glob));
}

function snippet(text: string): string {
  const line = text.split("\n", 1)[0] ?? "";
  return line.length > MAX_SNIPPET ? `${line.slice(0, MAX_SNIPPET)}…` : line;
}

export const astgrep: Engine<readonly Ban[]> = {
  name: "astgrep",

  async run({ root, files, config: bans }) {
    const rules = bans.map((ban) => ({ ban, matcher: toMatcher(ban) }));
    const violations: Violation[] = [];

    for (const file of files) {
      const lang = LANG_BY_EXT[extname(file)];
      if (lang === undefined) continue;

      const applicable = rules.filter(({ ban }) => appliesTo(ban, file));
      if (applicable.length === 0) continue;

      const tree = parse(lang, await readFile(join(root, file), "utf8")).root();

      for (const { ban, matcher } of applicable) {
        let matches;
        try {
          matches = tree.findAll(matcher);
        } catch (err) {
          throw new Error(`bans.${ban.id}: regra rejeitada pelo ast-grep`, { cause: err });
        }
        for (const node of matches) {
          violations.push({
            rule: `bans.${ban.id}`,
            engine: "astgrep",
            severity: "error",
            file,
            line: node.range().start.line + 1,
            message: `encontrado: ${snippet(node.text())}`,
            reason: ban.reason,
          });
        }
      }
    }

    return violations;
  },
};
