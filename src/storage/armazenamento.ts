/** Onde o conteúdo dos arquivos HTML fica guardado (SQLite por padrão; MongoDB na fase 5). */
export interface ArmazenamentoArquivos {
  /** Grava o conteúdo e devolve a chave para lê-lo depois. */
  salvar(conteudo: Buffer): Promise<string>;
  ler(chave: string): Promise<Buffer | null>;
  remover(chaves: readonly string[]): Promise<void>;
}
