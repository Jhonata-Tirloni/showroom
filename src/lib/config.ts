import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { ErroValidacao } from "./erros";

const urlCom = (esquemas: string[], mensagem: string) =>
  z
    .string()
    .trim()
    .refine((u) => esquemas.some((e) => u.startsWith(e)), { error: mensagem });

const esquemaDados = z.discriminatedUnion("provedor", [
  z.object({ provedor: z.literal("sqlite"), caminho: z.string().trim().min(1, { error: "Informe o caminho do arquivo SQLite." }) }),
  z.object({ provedor: z.literal("postgres"), url: urlCom(["postgres://", "postgresql://"], "A URL do PostgreSQL deve começar com postgres:// ou postgresql://.") }),
]);

const esquemaArquivos = z.discriminatedUnion("provedor", [
  // Conteúdo guardado no próprio banco de dados configurado acima (SQLite ou PostgreSQL).
  z.object({ provedor: z.literal("banco") }),
  z.object({
    provedor: z.literal("mongodb"),
    url: urlCom(["mongodb://", "mongodb+srv://"], "A URL do MongoDB deve começar com mongodb:// ou mongodb+srv://."),
    banco: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/, { error: "O nome do banco MongoDB deve ter apenas letras, números, _ ou -." }),
  }),
]);

const esquemaConfig = z.object({
  dados: esquemaDados,
  arquivos: esquemaArquivos.default({ provedor: "banco" }),
});

export type ConfigApp = z.output<typeof esquemaConfig>;

/** Caminho do arquivo de configuração (SHOWROOM_CONFIG permite outro local, ex.: testes E2E). */
export const CAMINHO_CONFIG_PADRAO = process.env.SHOWROOM_CONFIG || path.join(process.cwd(), "data", "config.json");

export const CONFIG_PADRAO: ConfigApp = {
  dados: { provedor: "sqlite", caminho: "data/showroom.sqlite" },
  arquivos: { provedor: "banco" },
};

const VARIAVEIS = ["SQLITE_CAMINHO", "POSTGRES_URL", "MONGODB_URL", "MONGODB_BANCO"] as const;

/** Valida uma configuração; a primeira mensagem do Zod vira ErroValidacao. */
export function validarConfig(bruto: unknown): ConfigApp {
  const r = esquemaConfig.safeParse(bruto);
  if (!r.success) throw new ErroValidacao(r.error.issues[0]?.message ?? "Arquivo de configuração inválido.");
  return r.data;
}

/** Variáveis de ambiente têm prioridade sobre o arquivo (útil em produção/containers). */
function aplicarAmbiente(config: ConfigApp): ConfigApp {
  const env = process.env;
  let r = config;
  if (env.POSTGRES_URL) r = { ...r, dados: { provedor: "postgres", url: env.POSTGRES_URL } };
  else if (env.SQLITE_CAMINHO) r = { ...r, dados: { provedor: "sqlite", caminho: env.SQLITE_CAMINHO } };
  if (env.MONGODB_URL) r = { ...r, arquivos: { provedor: "mongodb", url: env.MONGODB_URL, banco: env.MONGODB_BANCO || "showroom" } };
  return validarConfig(r);
}

/** Nomes das variáveis de ambiente que estão sobrescrevendo o arquivo de configuração. */
export function variaveisAmbienteAtivas(): string[] {
  return VARIAVEIS.filter((v) => Boolean(process.env[v]));
}

export function lerConfig(arquivo: string = CAMINHO_CONFIG_PADRAO): ConfigApp {
  if (!fs.existsSync(/*turbopackIgnore: true*/ arquivo)) return aplicarAmbiente(CONFIG_PADRAO);
  let bruto: unknown;
  try {
    bruto = JSON.parse(fs.readFileSync(/*turbopackIgnore: true*/ arquivo, "utf8"));
  } catch {
    throw new ErroValidacao("Arquivo de configuração inválido.");
  }
  return aplicarAmbiente(validarConfig(bruto));
}

export function salvarConfig(config: ConfigApp, arquivo: string = CAMINHO_CONFIG_PADRAO): void {
  const valida = validarConfig(config);
  fs.mkdirSync(/*turbopackIgnore: true*/ path.dirname(arquivo), { recursive: true });
  fs.writeFileSync(/*turbopackIgnore: true*/ arquivo, JSON.stringify(valida, null, 2), { encoding: "utf8", mode: 0o600 });
}

/** Esconde a senha de uma URL de conexão (`usuario:****@host`). */
export function mascararUrl(url: string): string {
  const m = url.match(/^([a-z][a-z0-9+.-]*:\/\/)([^/@]+@)?(.*)$/i);
  if (!m) return "****";
  const [, esquema, credenciais, resto] = m;
  if (!credenciais) return url;
  const usuario = credenciais.slice(0, -1).split(":")[0];
  return `${esquema}${usuario}:****@${resto}`;
}
