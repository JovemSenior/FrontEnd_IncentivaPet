import { useState, type ReactNode } from "react";
import { Avatar } from "./Avatar";
import { Compartilhar } from "./Compartilhar";
import { Galeria } from "./Fotos";
import { API_URL } from "../lib/api";
import { data as dataBr } from "../lib/format";
import type { Publicacao } from "../types";

/** Primeiras linhas do texto, cortadas numa palavra inteira, para a mensagem de compartilhar. */
function resumir(t: string, max = 180) {
  const limpo = t.replace(/\s+/g, " ").trim();
  if (limpo.length <= max) return limpo;
  return limpo.slice(0, max).replace(/\s+\S*$/, "") + "...";
}

/** Publicação no estilo de rede social: foto e nome da casa no topo, texto (com "Ver mais") e fotos embaixo. */
export function PostCard({
  p,
  casa,
  acoes,
  destaque,
}: {
  p: Publicacao;
  casa: { nome: string; fotoUrl: string | null } | null;
  acoes?: ReactNode;
  destaque?: boolean;
}) {
  const [aberto, setAberto] = useState(false);
  const longo = p.texto.length > 280 || p.texto.split("\n").length > 5;
  return (
    <article
      id={`publicacao-${p.id}`}
      className={`post ${destaque ? "post-destaque" : ""}`}
    >
      <header className="post-topo">
        <Avatar
          nome={casa?.nome ?? "Casa pet"}
          fotoUrl={casa?.fotoUrl}
          tamanho={44}
        />
        <div>
          <b>{casa?.nome ?? "Casa pet"}</b>
          <small className="suave">
            {dataBr(p.dataPublicacao)}
            {p.animalNome ? ` · ${p.animalNome}` : ""}
          </small>
        </div>
      </header>
      <div className="post-corpo">
        <h3>{p.titulo}</h3>
        <p className={`post-texto ${longo && !aberto ? "recortado" : ""}`}>
          {p.texto}
        </p>
        {longo && (
          <button
            type="button"
            className="post-vermais"
            onClick={() => setAberto(!aberto)}
            aria-expanded={aberto}
          >
            {aberto ? "Ver menos" : "Ver mais"}
          </button>
        )}
      </div>
      {p.fotos.length > 0 && (
        <Galeria fotos={p.fotos} alt={`Foto da publicação ${p.titulo}`} />
      )}
      <div className="linha-botoes">
        <Compartilhar
          pequeno
          titulo={p.titulo}
          subtitulo={p.animalNome ? `Sobre ${p.animalNome}` : undefined}
          foto={p.fotos[0]?.url}
          nomeCasa={casa?.nome ?? "Casa pet"}
          mensagem={`${p.titulo}\n\n${resumir(p.texto)}\n\nAcompanhe as novidades da ${casa?.nome ?? "casa"}:`}
          link={`${API_URL}/api/publico/compartilhar/publicacao/${p.id}`}
          arquivo={`publicacao-${p.id}`}
        />
        {acoes}
      </div>
    </article>
  );
}
