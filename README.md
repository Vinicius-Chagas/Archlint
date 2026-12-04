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

Status: esqueleto. Nada implementado ainda.
# Archlint
