# 0001: Montar sobre motores maduros em vez de fazer fork do lintel

Status: aceita · 2026-12-04

## Contexto

O lintel tem exatamente o design desejado (config única, motivos nas mensagens,
`rules <path>`, baseline), mas é um repositório jovem, sem comunidade, aparentemente
gerado em boa parte por IA, e escrito em Go. Um fork transferiria para nós a manutenção
de cinco adaptadores de linguagem, incluindo a parte mais frágil: a resolução de imports
(aliases do tsconfig, barrels, módulos).

## Decisão

Usar o lintel como **especificação**, não como código. Construir um núcleo pequeno em
TypeScript (config, contrato, orquestração) sobre motores maduros:

- `@ast-grep/napi` para regras estruturais;
- `dependency-cruiser` (API `cruise()`) para o grafo de dependências.

Trechos isolados do lintel podem ser portados se forem bons (licença MIT).

## Consequências

- O código próprio fica pequeno e inteiramente compreendido por quem mantém.
- Parse e resolução ficam com projetos que têm comunidade.
- Suporte a outra linguagem exige um novo adaptador para a ferramenta madura daquela
  linguagem (import-linter, go-arch-lint), não um parser novo.
- Ficamos limitados ao que os motores expõem; regras fora disso exigem engine própria.
