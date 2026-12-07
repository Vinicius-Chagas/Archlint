import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import { UserError } from "../errors.js";

// Todos os caminhos devolvidos aqui são relativos à raiz, com "/" como separador.

function git(root: string, args: string[]): string[] {
  let out: string;
  try {
    out = execFileSync("git", [...args, "-z"], { cwd: root, encoding: "utf8", stdio: "pipe" });
  } catch (err) {
    const detail = err instanceof Error && "stderr" in err ? String(err.stderr).trim() : "";
    throw new UserError(`não foi possível listar arquivos com git em ${root}\n${detail}`);
  }
  return out.split("\0").filter((f) => f !== "" && existsSync(join(root, f)));
}

/** Rastreados + não rastreados, respeitando o .gitignore. */
export function listAllFiles(root: string): string[] {
  return git(root, ["ls-files", "--cached", "--others", "--exclude-standard"]);
}

/** Alterados contra HEAD + não rastreados. Sem nenhum commit ainda, tudo conta como alterado. */
export function listChangedFiles(root: string): string[] {
  const hasHead = spawnSync("git", ["rev-parse", "--verify", "-q", "HEAD"], { cwd: root }).status === 0;
  if (!hasHead) return listAllFiles(root);

  const changed = git(root, ["diff", "--name-only", "--relative", "HEAD"]);
  const untracked = git(root, ["ls-files", "--others", "--exclude-standard"]);
  return [...new Set([...changed, ...untracked])].sort();
}

/** Expande os paths pedidos (arquivos ou diretórios, relativos a `cwd`). */
export function resolveTargets(root: string, cwd: string, paths: readonly string[]): string[] {
  let all: string[] | undefined;
  const out = new Set<string>();

  for (const p of paths) {
    const abs = resolve(cwd, p);
    const rel = relative(root, abs).split(sep).join("/");
    if (rel === ".." || rel.startsWith("../") || isAbsolute(rel)) throw new UserError(`${p} está fora do projeto (${root})`);
    if (!existsSync(abs)) throw new UserError(`${p} não existe`);

    if (statSync(abs).isDirectory()) {
      all ??= listAllFiles(root);
      const prefix = rel === "" ? "" : `${rel}/`;
      for (const f of all) if (f.startsWith(prefix)) out.add(f);
    } else {
      out.add(rel);
    }
  }

  return [...out].sort();
}
