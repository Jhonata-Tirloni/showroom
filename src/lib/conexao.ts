import fs from "node:fs";
import path from "node:path";
import { sql } from "kysely";
import { MongoClient } from "mongodb";
import type { ArmazenamentoArquivos } from "@/storage/armazenamento";
import { criarBancoArmazenamento } from "@/storage/bancoArmazenamento";
import { criarMongoArmazenamento } from "@/storage/mongoArmazenamento";
import { lerConfig, mascararUrl, type ConfigApp } from "./config";
import { criarDb, migrarParaUltima, type Db } from "./db";
import { ErroValidacao } from "./erros";

/** Banco de dados + armazenamento de arquivos, abertos a partir de uma configuração. */
export interface Conexao {
  config: ConfigApp;
  db: Db;
  armazenamento: ArmazenamentoArquivos;
  fechar(): Promise<void>;
}

const TEMPO_LIMITE_MS = 5000;

/** Troca a URL inteira por sua versão mascarada em mensagens de erro de drivers. */
function semSegredos(mensagem: string, config: ConfigApp): string {
  let m = mensagem;
  for (const url of [config.dados.provedor === "postgres" ? config.dados.url : "", config.arquivos.provedor === "mongodb" ? config.arquivos.url : ""]) {
    if (url) m = m.split(url).join(mascararUrl(url));
  }
  return m.replace(/:\/\/([^:/@\s]+):[^@\s]+@/g, "://$1:****@");
}

function erroConexao(alvo: "PostgreSQL" | "SQLite" | "MongoDB", erro: unknown, config: ConfigApp): ErroValidacao {
  const detalhe = erro instanceof Error ? erro.message || erro.name : String(erro);
  return new ErroValidacao(`Não foi possível conectar ao ${alvo}: ${semSegredos(detalhe, config)}`);
}

const nomeDados = (c: ConfigApp): "PostgreSQL" | "SQLite" => (c.dados.provedor === "postgres" ? "PostgreSQL" : "SQLite");

async function conectarMongo(config: ConfigApp): Promise<MongoClient | null> {
  if (config.arquivos.provedor !== "mongodb") return null;
  const cliente = new MongoClient(config.arquivos.url, { serverSelectionTimeoutMS: TEMPO_LIMITE_MS, connectTimeoutMS: TEMPO_LIMITE_MS });
  try {
    await cliente.connect();
    await cliente.db(config.arquivos.banco).command({ ping: 1 });
    return cliente;
  } catch (erro) {
    await cliente.close().catch(() => {});
    throw erroConexao("MongoDB", erro, config);
  }
}

/** Abre banco (aplicando migrações) e armazenamento. Em falha, nada fica aberto. */
export async function abrirConexao(config: ConfigApp): Promise<Conexao> {
  const db = criarDb(config);
  let mongo: MongoClient | null = null;
  try {
    try {
      await migrarParaUltima(db, config.dados.provedor);
    } catch (erro) {
      throw erroConexao(nomeDados(config), erro, config);
    }
    mongo = await conectarMongo(config);
  } catch (erro) {
    await db.destroy().catch(() => {});
    throw erro;
  }
  const cliente = mongo;
  return {
    config,
    db,
    armazenamento: cliente && config.arquivos.provedor === "mongodb" ? criarMongoArmazenamento(cliente, config.arquivos.banco) : criarBancoArmazenamento(db),
    async fechar() {
      await db.destroy();
      await cliente?.close();
    },
  };
}

/** Verifica se os destinos respondem, sem criar tabelas nem gravar nada. */
export async function testarConexao(config: ConfigApp): Promise<void> {
  if (config.dados.provedor === "sqlite") {
    // Para SQLite, basta o diretório existir (ou poder ser criado) e ser gravável; o arquivo é criado ao aplicar.
    try {
      const dir = path.dirname(path.resolve(config.dados.caminho));
      fs.mkdirSync(/*turbopackIgnore: true*/ dir, { recursive: true });
      fs.accessSync(/*turbopackIgnore: true*/ dir, fs.constants.W_OK);
    } catch (erro) {
      throw erroConexao("SQLite", erro, config);
    }
  } else {
    const db = criarDb(config);
    try {
      await sql`select 1`.execute(db);
    } catch (erro) {
      throw erroConexao("PostgreSQL", erro, config);
    } finally {
      await db.destroy().catch(() => {});
    }
  }
  await (await conectarMongo(config))?.close();
}

// Conexão única do processo, guardada em globalThis para sobreviver ao hot-reload em desenvolvimento.
const global = globalThis as unknown as { __showroomConexao?: Promise<Conexao> };

export function obterConexao(): Promise<Conexao> {
  global.__showroomConexao ??= abrirConexao(lerConfig()).catch((erro: unknown) => {
    global.__showroomConexao = undefined;
    throw erro;
  });
  return global.__showroomConexao;
}

/** Passa a usar a nova conexão. A anterior é fechada após um intervalo, para não cortar requisições em andamento. */
export async function substituirConexao(nova: Conexao): Promise<void> {
  const anterior = global.__showroomConexao;
  global.__showroomConexao = Promise.resolve(nova);
  if (anterior) {
    const antiga = await anterior.catch(() => null);
    if (antiga && antiga !== nova) setTimeout(() => void antiga.fechar().catch(() => {}), 30_000).unref();
  }
}
