import bcrypt from "bcryptjs";

// Custo reduzido apenas nos testes automatizados, para mantê-los rápidos.
const CUSTO = process.env.NODE_ENV === "test" ? 4 : 12;

let hashFicticio: Promise<string> | undefined;

export function gerarHashSenha(senha: string): Promise<string> {
  return bcrypt.hash(senha, CUSTO);
}

export function verificarSenha(senha: string, hash: string): Promise<boolean> {
  return bcrypt.compare(senha, hash);
}

/** Compara contra um hash real e descartável, para igualar o tempo de resposta quando o usuário não existe. */
export async function compararComHashFicticio(senha: string): Promise<false> {
  hashFicticio ??= gerarHashSenha("hash-ficticio-para-tempo-constante");
  await bcrypt.compare(senha, await hashFicticio);
  return false;
}
