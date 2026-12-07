import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // só os testes do projeto; os *.test.ts dentro de test/fixtures são dados de entrada
    include: ["test/*.test.ts"],
  },
});
