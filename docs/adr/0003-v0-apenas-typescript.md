# 0003: v0 suporta apenas TypeScript/JavaScript

Status: aceita · 2026-12-04

## Contexto

"Agnóstico de projeto" é o objetivo; "agnóstico de linguagem" seria desejável, mas
multiplica o trabalho antes de o contrato estar validado. Os projetos em uso hoje são
TypeScript (NestJS, Next.js).

## Decisão

O v0 suporta apenas TS/JS. A interface `Engine` e o schema da config não devem assumir
TypeScript, para permitir adaptadores de outras linguagens depois.

## Consequências

- Validação rápida do contrato em projetos reais.
- Qualquer coisa específica de TS fica dentro das engines, nunca no núcleo.
