import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

export function Rotulo({ children }: { children: ReactNode }) {
  return <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-tinta-suave">{children}</span>;
}

interface CampoProps extends InputHTMLAttributes<HTMLInputElement> {
  rotulo: string;
  name: string;
}

export function Campo({ rotulo, id, name, ...resto }: CampoProps) {
  const idCampo = id ?? name;
  return (
    <label htmlFor={idCampo} className="flex flex-col gap-1.5">
      <Rotulo>{rotulo}</Rotulo>
      <input
        id={idCampo}
        name={name}
        className="h-11 border-b-2 border-linha bg-transparent text-base outline-none transition-colors placeholder:text-tinta-suave/60 focus:border-tinta"
        {...resto}
      />
    </label>
  );
}

interface SelecaoProps extends SelectHTMLAttributes<HTMLSelectElement> {
  rotulo: string;
  name: string;
}

export function Selecao({ rotulo, id, name, children, ...resto }: SelecaoProps) {
  const idCampo = id ?? name;
  return (
    <label htmlFor={idCampo} className="flex flex-col gap-1.5">
      <Rotulo>{rotulo}</Rotulo>
      <select
        id={idCampo}
        name={name}
        className="h-11 border-b-2 border-linha bg-transparent text-base outline-none focus:border-tinta"
        {...resto}
      >
        {children}
      </select>
    </label>
  );
}

type VarianteBotao = "primario" | "secundario" | "perigo";

const ESTILOS_BOTAO: Record<VarianteBotao, string> = {
  primario: "bg-tinta text-papel hover:bg-sinal active:translate-y-px",
  secundario: "border border-tinta/70 text-tinta hover:bg-tinta hover:text-papel",
  perigo: "border border-sinal text-sinal hover:bg-sinal hover:text-white",
};

interface BotaoProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBotao;
  compacto?: boolean;
}

export function Botao({ variante = "primario", compacto = false, className = "", ...resto }: BotaoProps) {
  const tamanho = compacto ? "h-8 px-3 text-xs" : "h-11 px-5 text-sm";
  return (
    <button
      className={`${tamanho} ${ESTILOS_BOTAO[variante]} inline-flex cursor-pointer items-center justify-center gap-2 font-medium tracking-wide transition-[background-color,color,transform] duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...resto}
    />
  );
}

export function Alerta({ tipo, children }: { tipo: "erro" | "sucesso"; children: ReactNode }) {
  const cor = tipo === "erro" ? "border-sinal text-sinal" : "border-ok text-ok";
  return (
    <p role={tipo === "erro" ? "alert" : "status"} className={`border-l-4 ${cor} bg-superficie px-4 py-3 text-sm`}>
      {children}
    </p>
  );
}
