#!/usr/bin/env node
import { parseArgs } from "node:util";
import { check } from "./commands/check.js";
import { UserError } from "./errors.js";
import { ExitCode, type Format } from "./types.js";

const FORMATS: readonly Format[] = ["json", "text"];

const USAGE = `uso: archlint <comando> [opções]

comandos:
  check [paths...]   checa arquivos alterados (ou os paths dados)
  rules <path>       mostra as regras que se aplicam a um arquivo
  baseline           congela as violações atuais
  hook               modo hook do Claude Code (lê JSON do stdin)

opções:
  --format json|text   formato de saída (padrão: text)
  --all                checa o repositório inteiro
  -h, --help           mostra esta ajuda`;

async function main(): Promise<ExitCode> {
  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      options: {
        format: { type: "string", default: "text" },
        all: { type: "boolean", default: false },
        help: { type: "boolean", short: "h", default: false },
      },
    });
  } catch (err) {
    throw new UserError(`${err instanceof Error ? err.message : err}\n\n${USAGE}`);
  }
  const { positionals, values } = parsed;

  const [command, ...args] = positionals;

  if (values.help || !command) {
    console.log(USAGE);
    return values.help ? ExitCode.Ok : ExitCode.Error;
  }

  const format = values.format as Format;
  if (!FORMATS.includes(format)) {
    throw new UserError(`--format deve ser ${FORMATS.join(" ou ")}, recebido '${values.format}'`);
  }

  switch (command) {
    case "check":
      return check({ cwd: process.cwd(), paths: args, all: values.all, format });
    case "rules":
    case "baseline":
    case "hook":
      // TODO(M0): implementar em src/commands/<comando>.ts
      console.error(`archlint: '${command}' ainda não implementado`);
      return ExitCode.Error;
    default:
      console.error(`archlint: comando desconhecido '${command}'\n\n${USAGE}`);
      return ExitCode.Error;
  }
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (err: unknown) => {
    // erro de uso/config: mensagem legível; erro interno: stack completo para depurar
    console.error(err instanceof UserError ? `archlint: ${err.message}` : err);
    process.exitCode = ExitCode.Error;
  },
);
