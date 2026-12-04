#!/usr/bin/env node
import { parseArgs } from "node:util";
import { ExitCode } from "./types.js";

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
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      format: { type: "string", default: "text" },
      all: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });

  const [command] = positionals;

  if (values.help || !command) {
    console.log(USAGE);
    return values.help ? ExitCode.Ok : ExitCode.Error;
  }

  switch (command) {
    case "check":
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
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = ExitCode.Error;
  },
);
