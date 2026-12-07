import type { CheckResult } from "../types.js";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function formatText({ files, violations }: CheckResult): string {
  const checked = plural(files, "arquivo", "arquivos");
  if (violations.length === 0) return `nenhuma violação em ${checked}`;

  const lines = violations.map((v) => {
    const where = v.line === undefined ? v.file : `${v.file}:${v.line}`;
    return `${where}  ${v.rule}  ${v.message}\n  motivo: ${v.reason}`;
  });
  lines.push("", `${plural(violations.length, "violação", "violações")} em ${checked}`);
  return lines.join("\n");
}
