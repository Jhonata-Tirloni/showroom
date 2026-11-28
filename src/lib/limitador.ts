export interface OpcoesLimitador {
  maxFalhas: number;
  janelaMs: number;
  agora?: () => number;
  /** Acima deste número de chaves, entradas expiradas são descartadas. */
  maxChaves?: number;
}

export interface ResultadoVerificacao {
  permitido: boolean;
  segundosRestantes: number;
}

interface Entrada {
  falhas: number;
  inicio: number;
}

/** Limita falhas por chave em uma janela fixa (em memória, por processo). */
export function criarLimitador({ maxFalhas, janelaMs, agora = Date.now, maxChaves = 10_000 }: OpcoesLimitador) {
  const entradas = new Map<string, Entrada>();
  const expirou = (e: Entrada): boolean => agora() - e.inicio > janelaMs;

  function podar(): void {
    if (entradas.size < maxChaves) return;
    for (const [chave, e] of entradas) if (expirou(e)) entradas.delete(chave);
  }

  return {
    verificar(chave: string): ResultadoVerificacao {
      const e = entradas.get(chave);
      if (!e || expirou(e) || e.falhas < maxFalhas) return { permitido: true, segundosRestantes: 0 };
      return { permitido: false, segundosRestantes: Math.ceil((e.inicio + janelaMs - agora()) / 1000) };
    },

    registrarFalha(chave: string): void {
      podar();
      const e = entradas.get(chave);
      if (!e || expirou(e)) entradas.set(chave, { falhas: 1, inicio: agora() });
      else entradas.set(chave, { ...e, falhas: e.falhas + 1 });
    },

    limpar(chave: string): void {
      entradas.delete(chave);
    },

    tamanho(): number {
      return entradas.size;
    },
  };
}

export type Limitador = ReturnType<typeof criarLimitador>;
