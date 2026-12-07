# Roadmap

Cada marco deve terminar usável em um projeto real (Classical Press é o primeiro alvo).

## M0: esqueleto de pé
- [ ] `archlint check` carrega `arch.yaml`, roda **uma** regra de ast-grep (ban de `@ts-ignore`)
- [ ] saída `--format json` e `text`; exit codes 0/1/2
- [ ] build com tsup, `npm link` funcionando
- [ ] primeiro teste de integração sobre uma fixture

## M1: config de verdade
- [ ] schema zod completo para `bans` (com `reason` obrigatório)
- [ ] erros de config legíveis (exit 2)
- [ ] `check` por padrão só em arquivos alterados; `--all`

## M2: arquitetura
- [ ] engine depcruise: `layers` + `dependencies`
- [ ] `modules` com API pública
- [ ] `cycles`
- [ ] `archlint rules <path>`

## M3: adoção incremental
- [ ] `archlint baseline` e comparação no `check`
- [ ] aviso de entradas obsoletas no baseline

## M4: integração com o agente
- [ ] `archlint hook` (protocolo PostToolUse)
- [ ] documentar/gerar hook PreToolUse que protege config e baseline
- [ ] dogfooding: usar o archlint no próprio repositório

## M5: qualidade de testes
- [ ] `pairing`
- [ ] bans voltados a testes (mocks internos, `it.skip`)
- [ ] adaptador de teste de mutação (Stryker) restrito ao diff

## Depois
- outras linguagens via adaptadores (import-linter, go-arch-lint)
- `archlint init` que infere uma config inicial a partir da árvore atual

## Harness do agente (fora do archlint)
- [ ] hook que reforça "busca semântica primeiro" (cocoindex-code)
  - PostToolUse `mcp__cocoindex-code__.*`: grava marcador `/tmp/cocoindex-used-<session_id>`
  - PreToolUse `Grep|Glob|Bash` (no Bash, só se o comando tiver `grep`, `rg` ou `find`):
    sem marcador, bloqueia com exit 2 e devolve a instrução ao agente
  - bloqueia só a primeira tentativa por sessão: respeita a exceção "identificador exato"
    e não trava o agente se o servidor do cocoindex estiver fora do ar
  - opcional: UserPromptSubmit injetando um lembrete curto
