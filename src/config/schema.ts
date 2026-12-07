import { z } from "zod";

const reason = z
  .string({ error: "reason é obrigatório: toda regra precisa do seu porquê" })
  .trim()
  .min(1, "reason não pode ser vazio");

// Forma escrita no arch.yaml. `comment` e `pattern` são mutuamente exclusivos; validar
// com superRefine (e não com z.union) mantém as mensagens de erro diretas.
const rawBan = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/, "id deve ser kebab-case"),
    reason,
    paths: z.array(z.string().min(1)).min(1).optional(),
    /** Regex aplicada ao texto de comentários. */
    comment: z.string().min(1).optional(),
    /** Padrão estrutural (sintaxe de pattern do ast-grep). */
    pattern: z.string().min(1).optional(),
    /** Restrições sobre metavariáveis do pattern, ex.: { PATH: { regex: "..." } } */
    where: z
      .record(
        z.string().regex(/^[A-Z_][A-Z0-9_]*$/, "metavariável deve ser MAIÚSCULA, sem o $"),
        z.strictObject({ regex: z.string().min(1) }),
      )
      .optional(),
  })
  .superRefine((ban, ctx) => {
    if ((ban.comment === undefined) === (ban.pattern === undefined)) {
      ctx.addIssue({ code: "custom", message: "use exatamente um entre 'comment' e 'pattern'" });
    }
    if (ban.where !== undefined && ban.pattern === undefined) {
      ctx.addIssue({ code: "custom", path: ["where"], message: "'where' só vale junto com 'pattern'" });
    }
  });

// Forma normalizada que o resto do código consome: uma união discriminada, sem opcionais
// ambíguos.
const ban = rawBan.transform(({ id, reason, paths, comment, pattern, where }) => {
  const base = { id, reason, paths: paths ?? [] };
  return comment !== undefined
    ? { ...base, kind: "comment" as const, regex: comment }
    : { ...base, kind: "pattern" as const, pattern: pattern ?? "", where: where ?? {} };
});

export const configSchema = z
  .strictObject({
    version: z.literal(1, { error: "version deve ser 1" }),
    bans: z.array(ban).default([]),
  })
  .superRefine((config, ctx) => {
    const seen = new Set<string>();
    config.bans.forEach((b, i) => {
      if (seen.has(b.id)) {
        ctx.addIssue({ code: "custom", path: ["bans", i, "id"], message: `id duplicado: ${b.id}` });
      }
      seen.add(b.id);
    });
  });

export type Config = z.output<typeof configSchema>;
export type Ban = Config["bans"][number];
