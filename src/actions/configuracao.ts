"use server";

import { revalidatePath } from "next/cache";
import { exigirAdmin } from "@/lib/auth";
import { substituirConexao } from "@/lib/conexao";
import { obterServicos } from "@/lib/servicos";
import type { EntradaConfiguracao } from "@/services/configuracaoService";
import { executar, texto, type EstadoAcao } from "./estado";

function lerEntrada(form: FormData): EntradaConfiguracao {
  return {
    dadosProvedor: texto(form, "dadosProvedor"),
    sqliteCaminho: texto(form, "sqliteCaminho"),
    postgresUrl: texto(form, "postgresUrl"),
    arquivosProvedor: texto(form, "arquivosProvedor"),
    mongoUrl: texto(form, "mongoUrl"),
    mongoBanco: texto(form, "mongoBanco"),
  };
}

export async function testarConfiguracaoAction(_anterior: EstadoAcao, form: FormData): Promise<EstadoAcao> {
  return executar(async () => {
    const ator = await exigirAdmin();
    return (await obterServicos()).configuracao.testar(ator, lerEntrada(form));
  });
}

export async function aplicarConfiguracaoAction(_anterior: EstadoAcao, form: FormData): Promise<EstadoAcao> {
  return executar(async () => {
    const ator = await exigirAdmin();
    const r = await (await obterServicos()).configuracao.aplicar(ator, lerEntrada(form));
    await substituirConexao(r.conexao);
    revalidatePath("/", "layout");
    if (!r.copiouDados && r.conteudosCopiados === 0) {
      return "Configuração aplicada. O destino já tinha dados e passou a ser usado sem cópia — entre novamente se sua conta não existir nele.";
    }
    const ausentes = r.conteudosAusentes ? ` ${r.conteudosAusentes} conteúdo(s) não encontrado(s) na origem.` : "";
    return `Configuração aplicada.${r.copiouDados ? " Dados copiados para o novo banco." : ""} ${r.conteudosCopiados} conteúdo(s) copiado(s).${ausentes}`;
  });
}
