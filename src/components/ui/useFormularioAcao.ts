"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { ESTADO_INICIAL, type EstadoAcao } from "@/actions/estado";

type Acao = (anterior: EstadoAcao, form: FormData) => Promise<EstadoAcao>;

export interface FormularioAcao {
  estado: EstadoAcao;
  pendente: boolean;
  /** Use como `action` do form: mantém o envio funcionando sem JavaScript. */
  acao: (form: FormData) => void;
  /** Use como `onSubmit`: envia sem o reset automático do React, preservando o que foi digitado em caso de erro. */
  aoEnviar: (e: FormEvent<HTMLFormElement>) => void;
}

/**
 * O React 19 limpa campos não controlados sempre que uma action de formulário termina — inclusive
 * quando ela devolve um erro. Este hook envia pelo onSubmit (sem reset) e mantém o `action` como fallback.
 */
export function useFormularioAcao(acaoServidor: Acao): FormularioAcao {
  const [estado, acao, pendente] = useActionState(acaoServidor, ESTADO_INICIAL);

  function aoEnviar(e: FormEvent<HTMLFormElement>): void {
    e.preventDefault();
    const dados = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => acao(dados));
  }

  return { estado, pendente, acao, aoEnviar };
}
