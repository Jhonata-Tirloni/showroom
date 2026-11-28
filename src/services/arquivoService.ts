import crypto from "node:crypto";
import type { Db } from "@/lib/db";
import { ErroNaoEncontrado, ErroProibido, ErroValidacao } from "@/lib/erros";
import { agoraIso } from "@/lib/relogio";
import { criarArquivoRepository, type Observador } from "@/repositories/arquivoRepository";
import { criarAuditoriaRepository } from "@/repositories/auditoriaRepository";
import { criarUsuarioRepository } from "@/repositories/usuarioRepository";
import type { ArmazenamentoArquivos } from "@/storage/armazenamento";
import type {
  ArquivoEnviado,
  DadosArquivo,
  DadosEnvio,
  DetalheArquivo,
  FiltrosAdmin,
  FiltrosGaleria,
  ResumoArquivo,
  Tag,
} from "@/types/arquivo";
import type { Usuario } from "@/types/usuario";
import { esquemaDadosArquivo, validarArquivoHtml } from "@/validations/arquivo";
import { validar } from "@/validations/validar";

/** Quantidade de versões mantidas por arquivo; as mais antigas são apagadas. */
export const MAX_VERSOES = 4;

const NAO_ENCONTRADO = "Arquivo não encontrado.";

const sha256 = (b: Buffer): string => crypto.createHash("sha256").update(b).digest("hex");
const observador = (u: Usuario): Observador => ({ id: u.id, admin: u.papel === "admin" });
const ehAdmin = (u: Usuario): boolean => u.papel === "admin" && u.ativo;
const podeEditar = (u: Usuario, a: ResumoArquivo): boolean => ehAdmin(u) || a.dono.id === u.id;

function exigirAdmin(u: Usuario): void {
  if (!ehAdmin(u)) throw new ErroProibido();
}

export function criarArquivoService(db: Db, armazenamento: ArmazenamentoArquivos) {
  const arquivos = criarArquivoRepository(db);
  const usuarios = criarUsuarioRepository(db);

  /** Arquivo ativo que o usuário pode ver. Sem acesso => "não encontrado", para não revelar existência. */
  async function carregarVisivel(ator: Usuario, id: string): Promise<ResumoArquivo> {
    const a = ator.ativo ? await arquivos.buscarPorId(id) : null;
    if (!a || a.excluidoEm) throw new ErroNaoEncontrado(NAO_ENCONTRADO);
    const visivel = ehAdmin(ator) || a.visibilidade === "publico" || a.dono.id === ator.id || (await arquivos.temPermissao(id, ator.id));
    if (!visivel) throw new ErroNaoEncontrado(NAO_ENCONTRADO);
    return a;
  }

  async function carregarEditavel(ator: Usuario, id: string): Promise<ResumoArquivo> {
    const a = await carregarVisivel(ator, id);
    if (!podeEditar(ator, a)) throw new ErroProibido("Apenas o dono do arquivo ou um administrador pode alterá-lo.");
    return a;
  }

  async function carregarQualquer(id: string): Promise<ResumoArquivo> {
    const a = await arquivos.buscarPorId(id);
    if (!a) throw new ErroNaoEncontrado(NAO_ENCONTRADO);
    return a;
  }

  /** Normaliza a lista de acesso: só vale para privados, sem duplicados nem o dono, e apenas usuários ativos. */
  async function normalizarCompartilhamento(dados: Pick<DadosArquivo, "visibilidade" | "compartilhadoCom">, donoId: string): Promise<string[]> {
    if (dados.visibilidade === "publico") return [];
    const ids = [...new Set(dados.compartilhadoCom)].filter((id) => id !== donoId);
    for (const id of ids) {
      const u = await usuarios.buscarPorId(id);
      if (!u?.ativo) throw new ErroValidacao("Usuário selecionado para compartilhamento não encontrado.");
    }
    return ids;
  }

  async function detalhar(ator: Usuario, a: ResumoArquivo): Promise<DetalheArquivo> {
    const [versoes, compartilhadoCom] = await Promise.all([arquivos.listarVersoes(a.id), arquivos.listarCompartilhados(a.id)]);
    return {
      ...a,
      versoes: versoes.map(({ id: _id, conteudoRef: _ref, ...v }) => v),
      compartilhadoCom,
      podeEditar: podeEditar(ator, a),
    };
  }

  /**
   * Grava uma nova versão e aplica a retenção de MAX_VERSOES.
   * O conteúdo é salvo antes da transação (o armazenamento pode ser outro banco) e,
   * se a transação falhar, é removido. Conteúdos de versões descartadas são apagados após o commit.
   */
  async function gravarNovaVersao(ator: Usuario, a: ResumoArquivo, conteudo: Buffer, nomeOriginal: string, acao: string): Promise<void> {
    const chave = await armazenamento.salvar(conteudo);
    const numero = a.versaoAtual + 1;
    let descartadas: string[] = [];
    try {
      await db.transaction().execute(async (trx) => {
        const repo = criarArquivoRepository(trx);
        await repo.inserirVersao({
          id: crypto.randomUUID(),
          arquivo_id: a.id,
          numero,
          conteudo_ref: chave,
          nome_original: nomeOriginal,
          tamanho: conteudo.length,
          hash_sha256: sha256(conteudo),
          enviado_por: ator.id,
          criado_em: agoraIso(),
        });
        await repo.atualizar(a.id, { versao_atual: numero, atualizado_em: agoraIso() });
        const excedentes = (await repo.listarVersoes(a.id)).slice(MAX_VERSOES);
        await repo.removerVersoes(excedentes.map((v) => v.id));
        descartadas = excedentes.map((v) => v.conteudoRef);
        await criarAuditoriaRepository(trx).registrar({ usuarioId: ator.id, acao, alvo: a.id, detalhes: { versao: numero } });
      });
    } catch (erro) {
      await armazenamento.remover([chave]);
      throw erro;
    }
    await armazenamento.remover(descartadas);
  }

  return {
    async enviar(ator: Usuario, entrada: DadosEnvio): Promise<DetalheArquivo> {
      if (!ator.ativo) throw new ErroProibido();
      const dados = validar(esquemaDadosArquivo, entrada);
      validarArquivoHtml(entrada.arquivo);
      const compartilhadoCom = await normalizarCompartilhamento(dados, ator.id);

      const { conteudo, nome } = entrada.arquivo;
      const id = crypto.randomUUID();
      const agora = agoraIso();
      const chave = await armazenamento.salvar(conteudo);
      try {
        await db.transaction().execute(async (trx) => {
          const repo = criarArquivoRepository(trx);
          await repo.inserir({
            id,
            titulo: dados.titulo,
            descricao: dados.descricao,
            tag: dados.tag,
            visibilidade: dados.visibilidade,
            dono_id: ator.id,
            versao_atual: 1,
            criado_em: agora,
            atualizado_em: agora,
            excluido_em: null,
          });
          await repo.inserirVersao({
            id: crypto.randomUUID(),
            arquivo_id: id,
            numero: 1,
            conteudo_ref: chave,
            nome_original: nome,
            tamanho: conteudo.length,
            hash_sha256: sha256(conteudo),
            enviado_por: ator.id,
            criado_em: agora,
          });
          await repo.definirCompartilhados(id, compartilhadoCom);
          await criarAuditoriaRepository(trx).registrar({
            usuarioId: ator.id,
            acao: "arquivo.enviar",
            alvo: id,
            detalhes: { tag: dados.tag, visibilidade: dados.visibilidade },
          });
        });
      } catch (erro) {
        await armazenamento.remover([chave]);
        throw erro;
      }
      return detalhar(ator, await carregarQualquer(id));
    },

    async obterDetalhe(ator: Usuario, id: string): Promise<DetalheArquivo> {
      return detalhar(ator, await carregarVisivel(ator, id));
    },

    /** Conteúdo HTML de uma versão (padrão: a atual). */
    async obterConteudo(ator: Usuario, id: string, numero?: number): Promise<Buffer> {
      const a = await carregarVisivel(ator, id);
      const alvo = numero ?? a.versaoAtual;
      const versao = (await arquivos.listarVersoes(id)).find((v) => v.numero === alvo);
      const bytes = versao ? await armazenamento.ler(versao.conteudoRef) : null;
      if (!bytes) throw new ErroNaoEncontrado("Versão não encontrada.");
      return bytes;
    },

    async listarVisiveis(ator: Usuario, filtros: FiltrosGaleria): Promise<ResumoArquivo[]> {
      if (!ator.ativo) return [];
      return arquivos.listar({
        observador: observador(ator),
        tag: filtros.tag,
        busca: filtros.busca,
        donoId: filtros.escopo === "meus" ? ator.id : undefined,
      });
    },

    async contarPorTag(ator: Usuario): Promise<Record<Tag, number>> {
      return arquivos.contarPorTag({ observador: observador(ator) });
    },

    async listarParaAdmin(ator: Usuario, filtros: FiltrosAdmin): Promise<ResumoArquivo[]> {
      exigirAdmin(ator);
      return arquivos.listar({ situacao: filtros.situacao ?? "ativos", tag: filtros.tag, busca: filtros.busca });
    },

    async enviarNovaVersao(ator: Usuario, id: string, arquivo: ArquivoEnviado): Promise<DetalheArquivo> {
      const a = await carregarEditavel(ator, id);
      validarArquivoHtml(arquivo);
      const atual = (await arquivos.listarVersoes(id)).find((v) => v.numero === a.versaoAtual);
      if (atual?.hashSha256 === sha256(arquivo.conteudo)) throw new ErroValidacao("O arquivo enviado é idêntico à versão atual.");
      await gravarNovaVersao(ator, a, arquivo.conteudo, arquivo.nome, "arquivo.nova_versao");
      return detalhar(ator, await carregarQualquer(id));
    },

    /** Restaurar não reescreve o histórico: cria uma nova versão com o conteúdo escolhido. */
    async restaurarVersao(ator: Usuario, id: string, numero: number): Promise<DetalheArquivo> {
      const a = await carregarEditavel(ator, id);
      if (numero === a.versaoAtual) throw new ErroValidacao("Esta já é a versão atual.");
      const versao = (await arquivos.listarVersoes(id)).find((v) => v.numero === numero);
      const bytes = versao ? await armazenamento.ler(versao.conteudoRef) : null;
      if (!versao || !bytes) throw new ErroNaoEncontrado("Versão não encontrada.");
      await gravarNovaVersao(ator, a, bytes, versao.nomeOriginal, "arquivo.restaurar_versao");
      return detalhar(ator, await carregarQualquer(id));
    },

    async atualizarDados(ator: Usuario, id: string, entrada: DadosArquivo): Promise<DetalheArquivo> {
      const a = await carregarEditavel(ator, id);
      const dados = validar(esquemaDadosArquivo, entrada);
      const compartilhadoCom = await normalizarCompartilhamento(dados, a.dono.id);
      await db.transaction().execute(async (trx) => {
        const repo = criarArquivoRepository(trx);
        await repo.atualizar(id, {
          titulo: dados.titulo,
          descricao: dados.descricao,
          tag: dados.tag,
          visibilidade: dados.visibilidade,
          atualizado_em: agoraIso(),
        });
        await repo.definirCompartilhados(id, compartilhadoCom);
        await criarAuditoriaRepository(trx).registrar({ usuarioId: ator.id, acao: "arquivo.editar", alvo: id });
      });
      return detalhar(ator, await carregarQualquer(id));
    },

    async alterarDono(ator: Usuario, id: string, novoDonoId: string): Promise<DetalheArquivo> {
      exigirAdmin(ator);
      const a = await carregarVisivel(ator, id);
      const novoDono = await usuarios.buscarPorId(novoDonoId);
      if (!novoDono?.ativo) throw new ErroValidacao("Selecione um usuário ativo como novo dono.");
      await db.transaction().execute(async (trx) => {
        const repo = criarArquivoRepository(trx);
        await repo.atualizar(id, { dono_id: novoDonoId, atualizado_em: agoraIso() });
        const restantes = (await repo.listarCompartilhados(id)).map((u) => u.id).filter((uid) => uid !== novoDonoId);
        await repo.definirCompartilhados(id, restantes);
        await criarAuditoriaRepository(trx).registrar({ usuarioId: ator.id, acao: "arquivo.alterar_dono", alvo: id, detalhes: { de: a.dono.id, para: novoDonoId } });
      });
      return detalhar(ator, await carregarQualquer(id));
    },

    /** Exclusão lógica: o arquivo some da galeria, mas o admin pode restaurar ou expurgar. */
    async excluir(ator: Usuario, id: string): Promise<void> {
      await carregarEditavel(ator, id);
      await arquivos.atualizar(id, { excluido_em: agoraIso() });
      await criarAuditoriaRepository(db).registrar({ usuarioId: ator.id, acao: "arquivo.excluir", alvo: id });
    },

    async restaurarExcluido(ator: Usuario, id: string): Promise<void> {
      exigirAdmin(ator);
      const a = await carregarQualquer(id);
      if (!a.excluidoEm) throw new ErroValidacao("Este arquivo não está excluído.");
      await arquivos.atualizar(id, { excluido_em: null });
      await criarAuditoriaRepository(db).registrar({ usuarioId: ator.id, acao: "arquivo.restaurar", alvo: id });
    },

    /** Remove definitivamente um arquivo já excluído, incluindo todo o conteúdo armazenado. */
    async expurgar(ator: Usuario, id: string): Promise<void> {
      exigirAdmin(ator);
      const a = await carregarQualquer(id);
      if (!a.excluidoEm) throw new ErroValidacao("Exclua o arquivo antes de removê-lo definitivamente.");
      const refs = (await arquivos.listarVersoes(id)).map((v) => v.conteudoRef);
      await db.transaction().execute(async (trx) => {
        await criarArquivoRepository(trx).excluirDefinitivo(id);
        await criarAuditoriaRepository(trx).registrar({ usuarioId: ator.id, acao: "arquivo.expurgar", alvo: id, detalhes: { titulo: a.titulo } });
      });
      await armazenamento.remover(refs);
    },
  };
}

export type ArquivoService = ReturnType<typeof criarArquivoService>;
