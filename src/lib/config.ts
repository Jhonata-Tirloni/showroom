import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { ErroValidacao } from "./erros";

// Fase 5 adicionará PostgreSQL (dados) e MongoDB (arquivos) a estas uniões.
const esquemaConfig = z.object({
  dados: z.discriminatedUnion("provedor", [
    z.object({ provedor: z.literal("sqlite"), caminho: z.string().min(1) }),
  ]),
});

export type ConfigApp = z.infer<typeof esquemaConfig>;

export const CAMINHO_CONFIG_PADRAO = path.join(process.cwd(), "data", "config.json");

export const CONFIG_PADRAO: ConfigApp = {
  dados: { provedor: "sqlite", caminho: "data/showroom.sqlite" },
};

function validar(bruto: unknown): ConfigApp {
  const r = esquemaConfig.safeParse(bruto);
  if (!r.success) throw new ErroValidacao("Arquivo de configuração inválido.");
  return r.data;
}

function aplicarAmbiente(config: ConfigApp): ConfigApp {
  const caminhoEnv = process.env.SQLITE_CAMINHO;
  if (config.dados.provedor === "sqlite" && caminhoEnv) {
    return { ...config, dados: { ...config.dados, caminho: caminhoEnv } };
  }
  return config;
}

export function lerConfig(arquivo: string = CAMINHO_CONFIG_PADRAO): ConfigApp {
  if (!fs.existsSync(/*turbopackIgnore: true*/ arquivo)) return aplicarAmbiente(CONFIG_PADRAO);
  let bruto: unknown;
  try {
    bruto = JSON.parse(fs.readFileSync(/*turbopackIgnore: true*/ arquivo, "utf8"));
  } catch {
    throw new ErroValidacao("Arquivo de configuração inválido.");
  }
  return aplicarAmbiente(validar(bruto));
}

export function salvarConfig(config: ConfigApp, arquivo: string = CAMINHO_CONFIG_PADRAO): void {
  const valida = validar(config);
  fs.mkdirSync(/*turbopackIgnore: true*/ path.dirname(arquivo), { recursive: true });
  fs.writeFileSync(/*turbopackIgnore: true*/ arquivo, JSON.stringify(valida, null, 2), { encoding: "utf8", mode: 0o600 });
}
