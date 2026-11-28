import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { obterTemaEscolhido } from "@/lib/tema";
import "./globals.css";

const sans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--fonte-sans" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--fonte-mono" });

export const metadata: Metadata = {
  title: "Showroom — Galeria de HTML",
  description: "Galeria governada de arquivos HTML da equipe.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Tema escolhido vem do cookie e já sai no HTML do servidor: a página não "pisca" no tema errado.
  const tema = await obterTemaEscolhido();
  return (
    <html lang="pt-BR" data-tema={tema ?? undefined} className={`${sans.variable} ${mono.variable}`}>
      <body className="min-h-dvh font-sans antialiased">{children}</body>
    </html>
  );
}
