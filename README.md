# archlint (nome provisório)

CLI de arquitetura e qualidade de código, agnóstico de projeto, feito para agentes de
código consultarem e serem checados enquanto escrevem código.

```bash
archlint rules src/modules/billing/domain/invoice.ts   # o que posso fazer aqui?
archlint check --format json                           # checa o que mudou
archlint baseline                                      # congela a dívida existente
```

- Design: [docs/spec.md](docs/spec.md)
- Decisões: [docs/adr/](docs/adr/)
- Roadmap: [docs/roadmap.md](docs/roadmap.md)

Status: `check` funciona com `bans` (ast-grep), saída json/text e exit codes 0/1/2.
`rules`, `baseline` e `hook` ainda não. Exemplo de config em
[examples/arch.yaml](examples/arch.yaml).
