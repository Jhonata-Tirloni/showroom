import { z } from "zod";
import { ErroValidacao } from "@/lib/erros";
import { TAGS, VISIBILIDADES, type ArquivoEnviado } from "@/types/arquivo";

export const LIMITE_BYTES_ARQUIVO = 10 * 1024 * 1024;
const EXTENSOES = /\.html?$/i;

export const esquemaDadosArquivo = z.object({
  titulo: z.string().trim().min(1, { error: "Informe o título." }).max(150, { error: "O título deve ter no máximo 150 caracteres." }),
  descricao: z
    .string()
    .trim()
    .max(1000, { error: "A descrição deve ter no máximo 1000 caracteres." })
    .nullish()
    .transform((d) => (d ? d : null)),
  tag: z.enum(TAGS, { error: "Selecione uma tag: Dados, Simuladores, Descritivos ou Outros." }),
  visibilidade: z.enum(VISIBILIDADES, { error: "Selecione a visibilidade." }),
  compartilhadoCom: z.array(z.string().min(1)).max(500, { error: "Compartilhe com no máximo 500 pessoas." }),
});

export function validarArquivoHtml(arquivo: ArquivoEnviado): void {
  if (!EXTENSOES.test(arquivo.nome)) throw new ErroValidacao("Envie um arquivo .html ou .htm.");
  if (arquivo.conteudo.length === 0) throw new ErroValidacao("O arquivo está vazio.");
  if (arquivo.conteudo.length > LIMITE_BYTES_ARQUIVO) throw new ErroValidacao("O arquivo deve ter no máximo 10 MB.");
  // Byte nulo no início indica arquivo binário renomeado para .html.
  if (arquivo.conteudo.subarray(0, 8192).includes(0)) throw new ErroValidacao("O arquivo não parece ser um HTML de texto.");
}
