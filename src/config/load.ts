import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parse } from "yaml";
import { z } from "zod";
import { UserError } from "../errors.js";
import { configSchema, type Config } from "./schema.js";

export const CONFIG_FILE = "arch.yaml";

/** Sobe a partir de `from` até achar o arch.yaml; o diretório dele é a raiz do projeto. */
export function findRoot(from: string): string {
  for (let dir = from; ; dir = dirname(dir)) {
    if (existsSync(join(dir, CONFIG_FILE))) return dir;
    if (dirname(dir) === dir) {
      throw new UserError(`${CONFIG_FILE} não encontrado em ${from} nem acima`);
    }
  }
}

export function loadConfig(root: string): Config {
  const file = join(root, CONFIG_FILE);

  let raw: unknown;
  try {
    raw = parse(readFileSync(file, "utf8"));
  } catch (err) {
    throw new UserError(`${file}: YAML inválido\n${err instanceof Error ? err.message : err}`);
  }

  const result = configSchema.safeParse(raw);
  if (!result.success) {
    throw new UserError(`${file}: config inválida\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
