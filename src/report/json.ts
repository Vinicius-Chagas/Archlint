import type { CheckResult } from "../types.js";

export function formatJson({ files, violations }: CheckResult): string {
  return JSON.stringify(
    {
      version: 1,
      // baselined fica em 0 até o M3; já faz parte do contrato da saída
      summary: { files, violations: violations.length, baselined: 0 },
      violations,
    },
    null,
    2,
  );
}
