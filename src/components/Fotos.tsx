import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { urlImagem } from "../lib/api";
import { validarFoto } from "../lib/validators";
import type { Foto } from "../types";
import { Botao } from "./ui";

/**
 * Carrossel de fotos. No computador: setas para os lados (e teclas ← →). No celular: arrastar com o dedo.
 * Usa rolagem nativa com encaixe (scroll snap), então o gesto do dedo é o do próprio aparelho.
 */
export function Galeria({
  fotos,
  alt,
  vazio,
}: {
  fotos: Foto[];
  alt: string;
  vazio?: ReactNode;
}) {
  const [i, setI] = useState(0);
  const faixa = useRef<HTMLDivElement>(null);
  if (fotos.length === 0) return <div className="galeria-vazia">{vazio}</div>;

  const ir = (k: number) => {
    const el = faixa.current;
    if (!el) return;
    const alvo = Math.max(0, Math.min(fotos.length - 1, k));
    el.scrollTo({ left: alvo * el.clientWidth });
    setI(alvo);
  };
  const aoRolar = () => {
    const el = faixa.current;
    if (!el || el.clientWidth === 0) return;
    const k = Math.round(el.scrollLeft / el.clientWidth);
    if (k !== i) setI(k);
  };
  const tecla = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      ir(i - 1);
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      ir(i + 1);
    }
  };
  const varias = fotos.length > 1;

  return (
    <div
      className="galeria"
      role="group"
      aria-roledescription="carrossel"
      aria-label={alt}
      tabIndex={varias ? 0 : undefined}
      onKeyDown={varias ? tecla : undefined}
    >
      <div className="galeria-palco">
        <div className="galeria-faixa" ref={faixa} onScroll={aoRolar}>
          {fotos.map((f, k) => (
            <div className="galeria-foto" key={f.id} aria-hidden={k !== i}>
              <img
                src={urlImagem(f.url)}
                alt={k === i ? `${alt}, foto ${k + 1} de ${fotos.length}` : ""}
                loading={k === 0 ? "eager" : "lazy"}
                draggable={false}
              />
            </div>
          ))}
        </div>
        {varias && (
          <>
            <button
              type="button"
              className="seta seta-esq"
              onClick={() => ir(i - 1)}
              disabled={i === 0}
              aria-label="Foto anterior"
            >
              ‹
            </button>
            <button
              type="button"
              className="seta seta-dir"
              onClick={() => ir(i + 1)}
              disabled={i === fotos.length - 1}
              aria-label="Próxima foto"
            >
              ›
            </button>
            <span className="galeria-contador" aria-hidden>
              {i + 1} / {fotos.length}
            </span>
          </>
        )}
      </div>
      {varias && (
        <div className="pontos" role="group" aria-label="Escolher foto">
          {fotos.map((f, k) => (
            <button
              key={f.id}
              type="button"
              className={k === i ? "on" : ""}
              onClick={() => ir(k)}
              aria-label={`Ver foto ${k + 1} de ${fotos.length}`}
              aria-current={k === i}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** O que a responsável mudou nas fotos. Nada é enviado até ela clicar em Salvar. */
export interface EstadoFotos {
  removidas: number[];
  novas: File[];
}
export const fotosIntactas: EstadoFotos = { removidas: [], novas: [] };

interface EditorProps {
  existentes: Foto[];
  estado: EstadoFotos;
  onChange: (e: EstadoFotos) => void;
  max: number;
}

export function EditorFotos({
  existentes,
  estado,
  onChange,
  max,
}: EditorProps) {
  const [erro, setErro] = useState("");
  const entrada = useRef<HTMLInputElement>(null);
  const mantidas = existentes.filter((f) => !estado.removidas.includes(f.id));
  const total = mantidas.length + estado.novas.length;
  const previas = useMemo(
    () => estado.novas.map((f) => URL.createObjectURL(f)),
    [estado.novas],
  );
  useEffect(
    () => () => previas.forEach((u) => URL.revokeObjectURL(u)),
    [previas],
  );

  const adicionar = (lista: FileList | null) => {
    if (!lista) return;
    const aceitas: File[] = [];
    let msg = "";
    for (const f of Array.from(lista)) {
      const m = validarFoto(f);
      if (m) {
        msg = `${f.name}: ${m}`;
        continue;
      }
      if (total + aceitas.length >= max) {
        msg = `O limite é de ${max} fotos.`;
        break;
      }
      aceitas.push(f);
    }
    setErro(msg);
    if (aceitas.length)
      onChange({ ...estado, novas: [...estado.novas, ...aceitas] });
    if (entrada.current) entrada.current.value = "";
  };

  return (
    <div className="campo">
      <label htmlFor="fotos-in">
        Fotos ({total} de {max})
      </label>
      {(mantidas.length > 0 || estado.novas.length > 0) && (
        <ul className="fotos-editor">
          {mantidas.map((f) => (
            <li key={f.id}>
              <img src={urlImagem(f.url)} alt="Foto já enviada" />
              <Botao
                type="button"
                variante="perigo"
                pequeno
                onClick={() =>
                  onChange({
                    ...estado,
                    removidas: [...estado.removidas, f.id],
                  })
                }
              >
                Remover
              </Botao>
            </li>
          ))}
          {estado.novas.map((f, k) => (
            <li key={previas[k]}>
              <img src={previas[k]} alt={`Prévia de ${f.name}`} />
              <span className="selo selo-teal">Nova</span>
              <Botao
                type="button"
                variante="fantasma"
                pequeno
                onClick={() =>
                  onChange({
                    ...estado,
                    novas: estado.novas.filter((_, j) => j !== k),
                  })
                }
              >
                Tirar
              </Botao>
            </li>
          ))}
        </ul>
      )}
      {estado.removidas.length > 0 && (
        <p className="suave pequeno">
          {estado.removidas.length} foto(s) serão removidas ao salvar.{" "}
          <button
            type="button"
            className="link"
            onClick={() => onChange({ ...estado, removidas: [] })}
          >
            Desfazer
          </button>
        </p>
      )}
      <input
        id="fotos-in"
        ref={entrada}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        disabled={total >= max}
        onChange={(e) => adicionar(e.target.files)}
      />
      <small>
        JPG, PNG ou WEBP, até 5 MB cada. As fotos só são enviadas quando você
        clica em Salvar.
      </small>
      {erro && (
        <small className="erro" role="alert">
          {erro}
        </small>
      )}
    </div>
  );
}

/** Aplica as mudanças de fotos depois que o animal ou a publicação já existe. Devolve quantas falharam. */
export async function aplicarFotos(
  estado: EstadoFotos,
  enviar: (arquivo: File) => Promise<unknown>,
  remover: (fotoId: number) => Promise<unknown>,
): Promise<number> {
  let falhas = 0;
  for (const id of estado.removidas) {
    try {
      await remover(id);
    } catch {
      falhas++;
    }
  }
  for (const f of estado.novas) {
    try {
      await enviar(f);
    } catch {
      falhas++;
    }
  }
  return falhas;
}
