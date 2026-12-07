import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const CLI = fileURLToPath(new URL("../src/cli.ts", import.meta.url));
const fixture = (name: string) => fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url));

function archlint(cwd: string, ...args: string[]) {
  const r = spawnSync(process.execPath, ["--import", "tsx", CLI, ...args], { cwd, encoding: "utf8" });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr };
}

describe("archlint check", () => {
  it("reporta só as violações dos bans, respeitando paths e where", () => {
    const { code, stdout } = archlint(fixture("bans"), "check", "--all", "--format", "json");

    expect(code).toBe(1);
    const report = JSON.parse(stdout);
    expect(report.summary.violations).toBe(2);
    expect(report.violations).toEqual([
      expect.objectContaining({
        rule: "bans.no-ts-ignore",
        engine: "astgrep",
        file: "src/ignored.ts",
        line: 1,
        reason: "Corrija o tipo. Supressões só por humanos, via baseline.",
      }),
      expect.objectContaining({
        rule: "bans.no-internal-mocks",
        file: "src/user.test.ts",
        line: 1,
        reason: "Mock só em fronteiras externas. Use teste de integração.",
      }),
    ]);
  });

  it("sai com 0 quando os arquivos pedidos estão limpos", () => {
    const { code, stdout } = archlint(fixture("bans"), "check", "src/clean.ts");

    expect(code).toBe(0);
    expect(stdout).toContain("nenhuma violação em 1 arquivo");
  });

  it("mostra o motivo de cada violação no formato texto", () => {
    const { code, stdout } = archlint(fixture("bans"), "check", "--all");

    expect(code).toBe(1);
    expect(stdout).toContain("src/ignored.ts:1  bans.no-ts-ignore");
    expect(stdout).toContain("motivo: Corrija o tipo.");
  });

  it("sai com 2 e explica no stderr quando a regra não tem reason", () => {
    const { code, stdout, stderr } = archlint(fixture("invalid-config"), "check", "--all");

    expect(code).toBe(2);
    expect(stdout).toBe("");
    expect(stderr).toContain("reason é obrigatório");
  });
});
