# 0002: Um processo por invocação, sem daemon

Status: aceita · 2026-12-04

## Contexto

O CLI roda a cada edição do agente (hook) e em CI. Daemons (como `eslint_d` e `tsserver`)
reduzem o custo de inicialização, mas trazem ciclo de vida, estado obsoleto e
complexidade de comunicação.

## Decisão

Cada chamada é um processo novo que inicia, executa e termina com exit code. Performance
vem de:

- checar só arquivos alterados por padrão;
- cache em disco (ex.: `--cache` do dependency-cruiser);
- `import()` dinâmico das engines, carregando só o que o comando usa.

## Consequências

- Modelo simples, sem estado entre chamadas, fácil de testar.
- Se medições mostrarem latência inaceitável no hook, reavaliar (daemon opcional).
