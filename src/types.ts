// O contrato do núcleo. Tudo que não está aqui é detalhe de implementação.

export const ExitCode = {
  Ok: 0,
  Violations: 1,
  Error: 2,
} as const;
export type ExitCode = (typeof ExitCode)[keyof typeof ExitCode];

export type Severity = "error" | "warning";

export interface Violation {
  /** Id estável da regra, ex.: "bans.no-ts-ignore", "dependencies.domain" */
  rule: string;
  /** Engine que produziu a violação, ex.: "astgrep", "depcruise" */
  engine: string;
  severity: Severity;
  /** Caminho relativo à raiz do projeto */
  file: string;
  line?: number;
  /** O que aconteceu, neste caso concreto */
  message: string;
  /** Por que a regra existe (vem da config, obrigatório) */
  reason: string;
}

export type Format = "json" | "text";

export interface CheckResult {
  /** Quantos arquivos foram checados */
  files: number;
  violations: Violation[];
}

export interface EngineInput<TConfig> {
  /** Raiz do projeto (onde está o arch.yaml) */
  root: string;
  /** Arquivos a checar, relativos à raiz */
  files: readonly string[];
  /** Fatia da config que interessa a esta engine, já validada */
  config: TConfig;
}

export interface Engine<TConfig = unknown> {
  readonly name: string;
  run(input: EngineInput<TConfig>): Promise<Violation[]>;
}
