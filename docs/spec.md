# Especificação

## Contexto

Agentes de código produzem bem quando o harness é bom. Regras escritas em prompt são
seguidas às vezes; uma checagem determinística que falha e explica o motivo é seguida
sempre. Este projeto é a parte determinística do harness: um CLI que o agente chama
enquanto escreve código, mantendo o humano no controle das regras.

Origem: três pilares de qualidade para monolitos modulares.

1. **Testes de arquitetura (fitness functions):** direção de dependência, isolamento entre
   módulos, ciclos, restrição de bibliotecas, com baseline para congelar dívida existente.
2. **Padrões de projeto:** sem forçar GoF via testes; o sistema de tipos resolve a maior
   parte. Regras estruturais pontuais via AST (ast-grep).
3. **Testes inchados gerados por IA:** cortar pass-through, preferir integração com banco
   real, mock só em fronteiras, property-based testing e teste de mutação como métrica.

## Objetivos

- Uma interface única e estável para o agente: `check`, `rules`, `baseline`, `hook`.
- Saída estruturada em JSON com arquivo, linha, regra, mensagem e motivo.
- Rápido o bastante para rodar a cada edição do agente.
- Adoção incremental em projetos existentes via baseline.

## Não objetivos

- Reimplementar parsers ou resolução de imports (ver ADR 0001).
- Suportar várias linguagens no v0 (ver ADR 0003).
- Orquestrar agentes ou gerar código.
- Ser daemon (ver ADR 0002).

## Comandos

### `archlint check [paths...] [--all] [--format json|text]`

Sem argumentos, checa os arquivos alterados (`git diff --name-only` contra HEAD, mais
arquivos não rastreados). `--all` checa o repositório inteiro. Violações presentes no
baseline são ignoradas no exit code, mas podem ser listadas com `--show-baselined`.

### `archlint rules <path> [--format json|text]`

Responde "o que posso e não posso fazer neste arquivo?": em qual camada/módulo o arquivo
está, de quem ele pode depender, quais bans e convenções se aplicam, com os motivos.
Pensado para o agente consultar **antes** de escrever.

### `archlint baseline`

Grava as violações atuais em `.archlint-baseline.json`. Deve ser rodado por humanos.
`check` avisa quando entradas do baseline não existem mais (dívida paga), para que o
baseline seja regenerado e encolha.

### `archlint hook`

Modo para hooks `PostToolUse` do Claude Code. Lê o JSON do hook no stdin, extrai
`tool_input.file_path`, checa só esse arquivo e:

- sem violações: exit 0, sem saída;
- com violações: exit 2, violações formatadas para o agente no stderr.

Exemplo de `.claude/settings.json` no projeto-alvo:

```json
{
  "hooks": {
    "PostToolUse": [
      { "matcher": "Edit|Write", "hooks": [{ "type": "command", "command": "npx archlint hook" }] }
    ]
  }
}
```

### Proteção da régua

Documentar (e eventualmente gerar com `archlint init`) um hook `PreToolUse` que bloqueia
edições do agente em `arch.yaml`, `.archlint-baseline.json` e configs das engines.
O agente consulta e corrige; só humanos mudam regras.

## Configuração (`arch.yaml`), rascunho

```yaml
version: 1

layers:
  domain:
    path: "src/**/domain/**"
  application:
    path: "src/**/application/**"
  infra:
    path: "src/**/infra/**"

dependencies:
  - from: domain
    allow: []
    reason: O domínio não depende de nada; I/O entra por portas.
  - from: application
    allow: [domain]
    reason: Casos de uso orquestram o domínio, sem conhecer infraestrutura.
  - from: infra
    allow: [domain, application]
    reason: Infra implementa as portas definidas no núcleo.

modules:
  # monolito modular: cada pasta em src/modules/* é um módulo
  pattern: "src/modules/*"
  publicApi: "index.ts"
  reason: Módulos só se comunicam pela API pública para poderem evoluir isolados.

cycles:
  enabled: true
  reason: Ciclos impedem extrair ou testar módulos isoladamente.

bans:
  - id: no-ts-ignore
    comment: "@ts-ignore|@ts-nocheck"   # vira regra ast-grep com kind: comment + regex
    reason: Corrija o tipo. Supressões só por humanos, via baseline.
  - id: no-internal-mocks
    paths: ["**/*.spec.ts", "**/*.test.ts"]
    pattern: "jest.mock($PATH)"
    where: { PATH: { regex: "^['\"]\\.\\.?/" } }   # $PATH inclui as aspas do literal
    reason: Mock só em fronteiras externas. Use teste de integração.

pairing:
  - source: "src/**/domain/**/*.ts"
    requires: "{dir}/{name}.spec.ts"
    reason: Regra de negócio densa precisa de teste unitário.
```

Notas:
- `reason` é obrigatório em toda regra; o schema rejeita regra sem motivo.
- `bans` mapeiam para regras do ast-grep (pattern + constraints); `dependencies`,
  `modules` e `cycles` mapeiam para o dependency-cruiser.
- O formato é inspirado no `arch.yaml` do lintel (ver Referências).

## Saída JSON

```json
{
  "version": 1,
  "summary": { "files": 12, "violations": 2, "baselined": 5 },
  "violations": [
    {
      "rule": "dependencies.domain",
      "engine": "depcruise",
      "severity": "error",
      "file": "src/modules/billing/domain/invoice.ts",
      "line": 3,
      "message": "domain não pode importar infra (src/modules/billing/infra/prisma.ts)",
      "reason": "O domínio não depende de nada; I/O entra por portas."
    }
  ]
}
```

O identificador estável de uma violação (para o baseline) é `rule + file + hash da
mensagem normalizada`, sem a linha, para sobreviver a edições que deslocam o código.

## Engines

Cada engine implementa `Engine` (ver `src/types.ts`): recebe a config já validada e a
lista de arquivos, devolve `Violation[]`. O núcleo não conhece detalhes internos.

| Engine     | Biblioteca             | Cobre                                       |
|------------|------------------------|---------------------------------------------|
| astgrep    | `@ast-grep/napi`       | bans, supressões, placeholders, padrões     |
| depcruise  | `dependency-cruiser`   | camadas, módulos/API pública, ciclos, libs  |
| pairing    | (próprio, fs + glob)   | arquivos companheiros obrigatórios          |
| mutation   | Stryker (futuro)       | qualidade de testes no diff                 |

## Referências

- lintel (github.com/yasomaru/lintel): referência de design: `arch.yaml` único,
  `reason` nas mensagens, `rules <path>`, baseline, "agentes não suprimem".
  Não é dependência (repositório jovem, sem comunidade).
- Archgate: ADRs como fonte da verdade com regras executáveis.
- Qlty CLI: agregador de linters multilinguagem com checagem git-aware.
- ast-grep, dependency-cruiser: motores usados.
- CodeScene CodeHealth MCP: métrica de saúde de design para agentes.

## Questões em aberto

- Nome definitivo (`archlint`, `archguard` e `archcheck` já existem no npm).
- `rules <path>`: calcular a partir da config apenas, ou também listar violações atuais?
- Como expor regras de ast-grep cruas (YAML do próprio ast-grep) para casos avançados
  sem vazar a engine no schema principal?
- Teste de mutação: rodar dentro do `check` ou como comando separado (`archlint mutate`)?
