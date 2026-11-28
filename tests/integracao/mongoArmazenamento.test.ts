import { afterAll, describe } from "vitest";
import { abrirConexao, type Conexao } from "@/lib/conexao";
import { testarContratoArmazenamento } from "../storage/contrato";
import { configMongo } from "./helpers";

describe("mongoArmazenamento (GridFS)", () => {
  const abertas: Conexao[] = [];
  afterAll(async () => {
    for (const c of abertas) await c.fechar();
  });

  testarContratoArmazenamento(async () => {
    const c = await abrirConexao({ dados: { provedor: "sqlite", caminho: ":memory:" }, arquivos: configMongo() });
    abertas.push(c);
    return c.armazenamento;
  });
});
