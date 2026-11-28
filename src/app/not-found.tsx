import Link from "next/link";

export default function NaoEncontrado() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center px-6">
      <p className="font-mono text-8xl font-medium text-sinal">404</p>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">Página não encontrada</h1>
      <p className="mt-2 text-tinta-suave">O endereço não existe, foi removido ou você não tem acesso a ele.</p>
      <Link href="/" className="mt-8 inline-flex h-11 w-fit items-center bg-tinta px-5 text-sm font-medium text-papel hover:bg-sinal">
        Voltar para a galeria
      </Link>
    </main>
  );
}
