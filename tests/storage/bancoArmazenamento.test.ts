import { describe } from "vitest";
import { criarBancoArmazenamento } from "@/storage/bancoArmazenamento";
import { criarDbTeste } from "../helpers/db";
import { testarContratoArmazenamento } from "./contrato";

describe("bancoArmazenamento (SQLite)", () => {
  testarContratoArmazenamento(async () => criarBancoArmazenamento(await criarDbTeste()));
});
