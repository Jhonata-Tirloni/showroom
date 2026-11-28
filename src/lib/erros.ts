export type CodigoErro = "VALIDACAO" | "NAO_AUTORIZADO" | "PROIBIDO" | "NAO_ENCONTRADO" | "CONFLITO";

/** Erro de domínio: a mensagem é segura para ser exibida ao usuário. */
export abstract class ErroApp extends Error {
  abstract readonly codigo: CodigoErro;

  constructor(mensagem: string) {
    super(mensagem);
    this.name = new.target.name;
  }
}

export class ErroValidacao extends ErroApp {
  readonly codigo = "VALIDACAO";
}

export class ErroNaoAutorizado extends ErroApp {
  readonly codigo = "NAO_AUTORIZADO";
  constructor(mensagem = "Você precisa entrar para continuar.") {
    super(mensagem);
  }
}

export class ErroProibido extends ErroApp {
  readonly codigo = "PROIBIDO";
  constructor(mensagem = "Você não tem permissão para esta ação.") {
    super(mensagem);
  }
}

export class ErroNaoEncontrado extends ErroApp {
  readonly codigo = "NAO_ENCONTRADO";
  constructor(mensagem = "Registro não encontrado.") {
    super(mensagem);
  }
}

export class ErroConflito extends ErroApp {
  readonly codigo = "CONFLITO";
}

const MENSAGEM_GENERICA = "Ocorreu um erro inesperado. Tente novamente.";

/** Converte qualquer erro em uma mensagem exibível, sem vazar detalhes internos. */
export function mensagemDeErro(erro: unknown): string {
  return erro instanceof ErroApp ? erro.message : MENSAGEM_GENERICA;
}
