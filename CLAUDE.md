# archlint (nome provisório)

CLI de qualidade de código e arquitetura **agnóstico de projeto**, feito para ser usado
por agentes de código (Claude Code e similares) enquanto produzem código, e também em CI.
O agente consulta as regras antes de escrever (`rules`), é checado depois de editar
(`check` / `hook`) e recebe violações em JSON, com o **motivo** de cada regra.

Leia `docs/spec.md` para o design completo e `docs/adr/` para as decisões já tomadas.

## Modo de trabalho (importante)

- O Vinicius implementa; Claude **revisa**. Por padrão, não gere implementações completas
  de comandos ou engines. Explique, aponte problemas, sugira abordagens e revise o código
  escrito. Só gere código quando ele pedir explicitamente.
- O projeto não é uma "software factory": nada de spawnar subagentes para construir
  partes inteiras em paralelo.
- Commits pequenos e atômicos.

## Princípios

1. **Não reimplementar analisadores.** Parse e resolução de imports ficam com motores
   maduros (ast-grep, dependency-cruiser). O código deste projeto é o contrato,
   a configuração e a orquestração. Ver ADR 0001.
2. **Contrato estável e previsível.** stdout = resultado, stderr = humanos/erros,
   exit codes fixos. Ver seção abaixo.
3. **Toda regra carrega o seu porquê.** `reason` é obrigatório no schema e aparece
   em toda saída.
4. **O agente não mexe na régua.** Config e baseline são editados só por humanos.
5. **Escopo pequeno.** v0 é só TypeScript/JavaScript. Ver ADR 0003.

## Stack

- Node >= 22, TypeScript, ESM (`"type": "module"`)
- Build: tsup (um único `dist/cli.js` com shebang)
- Testes: vitest
- Config: `arch.yaml` lido com `yaml` e validado com `zod`
- Engines: `@ast-grep/napi` (regras estruturais), `dependency-cruiser` via API `cruise()` (grafo)

## Arquitetura

```
src/
  cli.ts          # parse de args (node:util parseArgs) e despacho
  commands/       # check, rules, baseline, hook
  config/         # schema zod + carregamento do arch.yaml
  engines/        # adaptadores; cada um implementa Engine (src/types.ts)
  report/         # formatadores json e text
  types.ts        # Violation, Engine, ExitCode
```

Regra de dependência interna: `commands` → `config`, `engines`, `report`, `types`.
`engines` não importam `commands` nem `report`. O núcleo não conhece detalhes de
nenhuma engine específica além da interface `Engine`.

## Contrato da CLI

| Canal     | Uso                                              |
|-----------|--------------------------------------------------|
| stdout    | resultado (`--format json` ou `text`)            |
| stderr    | mensagens para humanos, erros                    |
| exit 0    | sem violações                                    |
| exit 1    | há violações novas (fora do baseline)            |
| exit 2    | erro de config ou erro interno                   |

Exceção: o subcomando `hook` segue o protocolo de hooks do Claude Code (exit 2 com
violações no stderr para devolver o feedback ao agente). Ver `docs/spec.md`.

## Testes

Este projeto segue as próprias regras que vai impor:

- Testes de integração sobre repositórios fixture em `test/fixtures/` (pequenos projetos
  reais com violações conhecidas), executando a CLI de verdade.
- Sem mocks de módulos internos. Mock só em fronteiras que não controlamos, se houver.
- Unitários só para lógica pura e densa (ex.: comparação com baseline, merge de config).
- Sem testes de pass-through.

## Comandos

```bash
npm run build      # tsup -> dist/cli.js
npm run dev -- check   # roda a CLI a partir do fonte (tsx)
npm test           # vitest
npm run typecheck  # tsc --noEmit
npm link           # disponibiliza `archlint` no terminal
```
