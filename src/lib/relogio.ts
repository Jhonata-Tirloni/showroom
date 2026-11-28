let ultimo = 0;

/**
 * Data/hora atual em ISO-8601, estritamente crescente dentro do processo.
 * Garante ordenação estável por data mesmo para operações no mesmo milissegundo.
 */
export function agoraIso(): string {
  ultimo = Math.max(Date.now(), ultimo + 1);
  return new Date(ultimo).toISOString();
}
