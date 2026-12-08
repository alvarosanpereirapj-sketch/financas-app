"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import {
  ERRO_ARMAZENAMENTO,
  contarUsos,
  normalizarDados,
  novaCategoria,
  plural,
  planejarExclusao,
  salvarCategorias,
  salvarLancamentos,
  validarDados,
  validarMudancaDeTipo,
  type Categoria,
  type DadosCategoria,
} from "@/lib/categorias";
import { usarCategorias, usarLancamentos } from "@/lib/use-categorias";
import { CartaoCategoria } from "./cartao-categoria";
import { ConfirmarExclusao } from "./confirmar-exclusao";
import { Dialogo } from "./dialogo";
import { FormularioCategoria } from "./formulario-categoria";

type Edicao = { modo: "nova" } | { modo: "editar"; categoria: Categoria } | null;

export function GerenciadorCategorias() {
  const categorias = usarCategorias();
  const lancamentos = usarLancamentos();
  const [edicao, setEdicao] = useState<Edicao>(null);
  const [aExcluir, setAExcluir] = useState<Categoria | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const usos = useMemo(() => contarUsos(lancamentos), [lancamentos]);
  const ordenadas = useMemo(
    () => [...categorias].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    [categorias]
  );

  function abrirNova() {
    setAviso(null);
    setEdicao({ modo: "nova" });
  }

  function salvarFormulario(dados: DadosCategoria): string | null {
    if (edicao?.modo === "editar") {
      const id = edicao.categoria.id;
      const erro = validarDados(dados, categorias, id) ?? validarMudancaDeTipo(id, dados.tipo, lancamentos);
      if (erro) return erro;

      const lista = categorias.map((c) => (c.id === id ? { ...c, ...normalizarDados(dados) } : c));
      if (!salvarCategorias(lista)) return ERRO_ARMAZENAMENTO;
      setAviso(`Categoria "${dados.nome.trim()}" atualizada.`);
    } else {
      const erro = validarDados(dados, categorias);
      if (erro) return erro;

      const nova = novaCategoria(dados);
      if (!salvarCategorias([...categorias, nova])) return ERRO_ARMAZENAMENTO;
      setAviso(`Categoria "${nova.nome}" criada.`);
    }

    setEdicao(null);
    return null;
  }

  function confirmarExclusao(destinoId?: string): string | null {
    if (!aExcluir) return null;

    const resultado = planejarExclusao(aExcluir.id, categorias, lancamentos, destinoId);
    if ("erro" in resultado) return resultado.erro;

    // Primeiro move os lançamentos e só depois remove a categoria.
    // Se a segunda gravação falhar, nenhum dado se perde.
    if (resultado.movidos > 0 && !salvarLancamentos(resultado.lancamentos)) return ERRO_ARMAZENAMENTO;
    if (!salvarCategorias(resultado.categorias)) return ERRO_ARMAZENAMENTO;

    setAviso(
      resultado.movidos > 0
        ? `"${aExcluir.nome}" excluída. ${plural(resultado.movidos, "lançamento movido", "lançamentos movidos")} para "${resultado.destino?.nome}".`
        : `Categoria "${aExcluir.nome}" excluída.`
    );
    setAExcluir(null);
    return null;
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl leading-tight">Categorias</h1>
          <p className="mt-2 max-w-md text-tinta/70">
            Organize seus ganhos e gastos do seu jeito. Elas aparecem nos lançamentos.
          </p>
        </div>
        <button
          type="button"
          onClick={abrirNova}
          className="inline-flex items-center gap-2 rounded-lg bg-musgo px-4 py-2 text-sm font-medium text-papel hover:opacity-90"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nova categoria
        </button>
      </header>

      <p role="status" className="min-h-5 text-sm text-musgo">
        {aviso}
      </p>

      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ordenadas.map((c) => (
          <li key={c.id}>
            <CartaoCategoria
              categoria={c}
              usos={usos[c.id] ?? 0}
              onEditar={() => {
                setAviso(null);
                setEdicao({ modo: "editar", categoria: c });
              }}
              onExcluir={() => {
                setAviso(null);
                setAExcluir(c);
              }}
            />
          </li>
        ))}
      </ul>

      <Dialogo
        aberto={edicao !== null}
        titulo={edicao?.modo === "editar" ? "Editar categoria" : "Nova categoria"}
        onFechar={() => setEdicao(null)}
      >
        {edicao && (
          <FormularioCategoria
            inicial={edicao.modo === "editar" ? edicao.categoria : undefined}
            onSalvar={salvarFormulario}
            onCancelar={() => setEdicao(null)}
          />
        )}
      </Dialogo>

      <Dialogo aberto={aExcluir !== null} titulo="Excluir categoria" onFechar={() => setAExcluir(null)}>
        {aExcluir && (
          <ConfirmarExclusao
            categoria={aExcluir}
            categorias={categorias}
            lancamentos={lancamentos}
            onConfirmar={confirmarExclusao}
            onCancelar={() => setAExcluir(null)}
          />
        )}
      </Dialogo>
    </div>
  );
}
