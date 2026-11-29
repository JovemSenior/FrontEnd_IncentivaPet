import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../components/Auth";
import { Gato } from "../components/Layout";
import { Galeria } from "../components/Fotos";
import { PostCard } from "../components/PostCard";
import {
  Aparecer,
  Anel,
  Botao,
  Cartao,
  CartoesSkeleton,
  Janela,
  Selo,
  Skeleton,
  useCarregar,
} from "../components/ui";
import { api, urlImagem } from "../lib/api";
import { especieNome, progressoTexto, sexoNome } from "../lib/format";
import type { Animal, Publicacao } from "../types";

const passos = [
  {
    t: "Escolha",
    d: "Veja na estante o que está faltando na casa: ração, remédios, caminhas, dinheiro.",
  },
  {
    t: "Doe",
    d: "Faça o Pix no seu banco ou entregue direto. O site nunca mexe no seu dinheiro.",
  },
  { t: "Registre", d: "Conte aqui o que você doou e envie o comprovante." },
  {
    t: "Acompanhe",
    d: "A responsável confere, confirma e a barra de progresso da meta sobe.",
  },
];

function Novidades() {
  const casa = useCarregar(() => api.casaPublica(), []);
  const [itens, setItens] = useState<Publicacao[]>([]);
  const [pagina, setPagina] = useState(0);
  const [total, setTotal] = useState(1);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [alvoPronto, setAlvoPronto] = useState(false);
  const [destaque, setDestaque] = useState<number | null>(null);
  const loc = useLocation();
  // link compartilhado: /?publicacao=ID abre a página inicial e desce sozinho até essa publicação
  const alvo =
    Number(new URLSearchParams(loc.search).get("publicacao")) || null;

  useEffect(() => {
    if (!alvo) return;
    let vivo = true;
    api
      .publicacao(alvo)
      .then((p) => {
        if (!vivo) return;
        setItens((atual) =>
          atual.some((a) => a.id === p.id) ? atual : [p, ...atual],
        );
        setAlvoPronto(true);
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [alvo]);

  useEffect(() => {
    if (!alvo || !alvoPronto) return;
    setDestaque(alvo);
    const ir = () =>
      document
        .getElementById(`publicacao-${alvo}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    // roda de novo depois, porque as imagens da página carregam e empurram o conteúdo
    const t1 = window.setTimeout(ir, 450);
    const t2 = window.setTimeout(ir, 1400);
    const t3 = window.setTimeout(() => setDestaque(null), 6000);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [alvo, alvoPronto]);

  useEffect(() => {
    let vivo = true;
    setCarregando(true);
    api
      .publicacoes(pagina, 3)
      .then((r) => {
        if (!vivo) return;
        setItens((atual) => [
          ...atual,
          ...r.conteudo.filter((n) => !atual.some((a) => a.id === n.id)),
        ]);
        setTotal(r.totalPaginas);
        setErro("");
      })
      .catch((e) => {
        if (vivo) setErro(e instanceof Error ? e.message : "Erro ao carregar");
      })
      .finally(() => {
        if (vivo) setCarregando(false);
      });
    return () => {
      vivo = false;
    };
  }, [pagina]);
  if (!carregando && !erro && itens.length === 0) return null;
  return (
    <section aria-labelledby="novidades">
      <h2 id="novidades" className="secao-titulo">
        Novidades da casa
      </h2>
      <div className="posts">
        {itens.map((p) => (
          <PostCard
            key={p.id}
            p={p}
            casa={casa.dados}
            destaque={destaque === p.id}
          />
        ))}
      </div>
      {carregando && <Skeleton h={160} />}
      {erro && (
        <p className="suave" role="alert">
          {erro}
        </p>
      )}
      {!carregando && pagina + 1 < total && (
        <div className="linha-botoes">
          <Botao variante="suave" onClick={() => setPagina(pagina + 1)}>
            Ver mais novidades
          </Botao>
        </div>
      )}
    </section>
  );
}

function Animais() {
  const lista = useCarregar(() => api.animais(), []);
  const [aberto, setAberto] = useState<Animal | null>(null);
  const animais = lista.dados ?? [];
  // "Ver mais": celular mostra 3 por vez; computador mostra uma fileira por vez
  const [grade, setGrade] = useState<HTMLDivElement | null>(null);
  const [passo, setPasso] = useState(3);
  const [cliques, setCliques] = useState(0);
  useEffect(() => {
    if (!grade) return;
    const medir = () => {
      const celular = window.matchMedia("(max-width: 699px)").matches;
      const colunas = getComputedStyle(grade)
        .gridTemplateColumns.split(" ")
        .filter(Boolean).length;
      setPasso(celular ? 3 : Math.max(1, colunas));
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(grade);
    return () => ro.disconnect();
  }, [grade]);
  if (lista.carregando || animais.length === 0)
    return lista.carregando ? <Skeleton h={120} /> : null;
  const visiveis = passo * (1 + cliques);
  const mostrados = animais.slice(0, visiveis);
  return (
    <section aria-labelledby="animais">
      <h2 id="animais" className="secao-titulo">
        Quem mora na casa
      </h2>
      <div className="grade-animais" ref={setGrade}>
        {mostrados.map((a) => (
          <button
            key={a.id}
            type="button"
            className="animal"
            onClick={() => setAberto(a)}
            aria-label={`Ver detalhes de ${a.nome}`}
          >
            <div className="animal-foto">
              {a.fotos[0] ? (
                <img src={urlImagem(a.fotos[0].url)} alt="" loading="lazy" />
              ) : (
                <Gato tam={56} />
              )}
            </div>
            <div className="animal-corpo">
              <b>{a.nome}</b>
              <small>
                {especieNome[a.especie]} · {sexoNome[a.sexo]}
                {a.idade ? ` · ${a.idade}` : ""}
              </small>
            </div>
          </button>
        ))}
      </div>
      {animais.length > visiveis && (
        <div className="ver-tudo">
          <Botao variante="suave" onClick={() => setCliques(cliques + 1)}>
            Ver mais
          </Botao>
        </div>
      )}
      <Janela
        aberta={!!aberto}
        titulo={aberto?.nome ?? ""}
        onFechar={() => setAberto(null)}
        larga
      >
        {aberto && (
          <>
            <Galeria
              fotos={aberto.fotos}
              alt={`Foto de ${aberto.nome}`}
              vazio={<Gato tam={80} />}
            />
            <div className="selos">
              <Selo cor="teal">{especieNome[aberto.especie]}</Selo>
              <Selo cor="gray">{sexoNome[aberto.sexo]}</Selo>
              {aberto.idade && <Selo cor="gray">{aberto.idade}</Selo>}
              {aberto.castrado && <Selo cor="green">Castrado</Selo>}
              {aberto.vacinado && <Selo cor="green">Vacinado</Selo>}
            </div>
            <p>{aberto.descricao}</p>
            {aberto.informacoes && (
              <p className="suave">{aberto.informacoes}</p>
            )}
          </>
        )}
      </Janela>
    </section>
  );
}

export default function Home() {
  const { usuario } = useAuth();
  const casa = useCarregar(() => api.casaPublica(), []);
  const itens = useCarregar(
    () => (usuario ? api.itens() : Promise.resolve([])),
    [usuario?.id],
  );
  const emFalta = (itens.dados ?? []).filter((i) => i.podeAjudar).slice(0, 4);
  const ajudar =
    usuario?.tipo === "RESPONSAVEL"
      ? "/painel"
      : usuario
        ? "/estante"
        : "/cadastro";

  return (
    <div className="pagina">
      <section className="hero">
        <div className="hero-texto">
          <h1>Pouco para você. Tudo para eles.</h1>
          <p className="lead">
            Veja o que está faltando, doe em poucos minutos e acompanhe cada
            doação chegando a quem precisa.
          </p>
          <div className="linha-botoes">
            <Link to={ajudar} className="btn btn-primario btn-grande">
              <span>{usuario ? "Ver a estante" : "Quero ajudar"}</span>
            </Link>
            {!usuario && (
              <Link to="/entrar" className="btn btn-suave btn-grande">
                <span>Já tenho conta</span>
              </Link>
            )}
          </div>
        </div>

        <div className="hero-logo">
          {casa.carregando ? (
            <Skeleton h={300} r={20} />
          ) : casa.dados?.fotoUrl ? (
            <img
              src={urlImagem(casa.dados.fotoUrl)}
              alt="Logo do Incentiva Pet"
            />
          ) : (
            <Gato tam={140} />
          )}
        </div>
      </section>

      <section className="sobre" aria-labelledby="sobre-casa">
        <h2 id="sobre-casa">
          Conheça a casa <span className="nome-gato">Gato Amarelo</span>
        </h2>
        <p>
          A <span className="nome-gato">Gato Amarelo</span> é uma casa de
          acolhimento mantida por uma única pessoa, que cuida de cerca de 50
          bichinhos, quase todos gatos. Ali, cada animal recebe comida, abrigo e
          cuidado todos os dias.
        </p>
        <p>
          Manter tudo isso custa caro: ração, areia, remédios, vacinas e
          castrações não dão trégua. Por isso a casa depende da ajuda de quem
          quer fazer a diferença na vida desses animais.
        </p>
        <p>
          O Incentiva Pet foi criado para facilitar essa ajuda. Aqui você vê
          exatamente o que a <span className="nome-gato">Gato Amarelo</span>{" "}
          precisa, escolhe se quer doar produtos ou dinheiro, registra a doação
          e acompanha o quanto já foi arrecadado. Tudo com transparência: cada
          doação só entra na conta depois que a responsável confirma.
        </p>
      </section>

      <section aria-labelledby="como">
        <h2 id="como" className="secao-titulo">
          Como funciona
        </h2>
        <div className="passos">
          {passos.map((p, i) => (
            <Aparecer key={p.t}>
              <Cartao className="passo">
                <span className="passo-num" aria-hidden>
                  {i + 1}
                </span>
                <h3>{p.t}</h3>
                <p>{p.d}</p>
              </Cartao>
            </Aparecer>
          ))}
        </div>
      </section>

      <Novidades />
      <Animais />

      {usuario ? (
        <section aria-labelledby="falta">
          <div className="secao-linha">
            <h2 id="falta" className="secao-titulo">
              Precisando de ajuda agora
            </h2>
          </div>
          {itens.carregando ? (
            <CartoesSkeleton n={4} h={150} />
          ) : emFalta.length === 0 ? (
            <p className="suave">
              Nenhum item em falta no momento. Obrigado por cada ajuda!
            </p>
          ) : (
            <div className="grade">
              {emFalta.map((i) => (
                <Aparecer key={i.id}>
                  <Link
                    to={
                      usuario.tipo === "DOADOR"
                        ? `/doar?tipo=${i.aceitaProduto ? "produto" : "dinheiro"}&item=${i.id}`
                        : "/painel/estante"
                    }
                    className="mini"
                  >
                    <Anel pct={i.percentual} tamanho={64} />
                    <div>
                      <b>{i.titulo}</b>
                      <small>{progressoTexto(i)}</small>
                    </div>
                  </Link>
                </Aparecer>
              ))}
            </div>
          )}
          <div className="ver-tudo">
            <Link to="/estante" className="btn btn-fantasma">
              <span>Ver tudo</span>
            </Link>
          </div>
        </section>
      ) : (
        <section className="convite">
          <Cartao inclinar={false}>
            <h2>Quer ver a estante e a chave Pix?</h2>
            <p>
              Para proteger a casa e os bichinhos, a lista do que falta e os
              dados para doar ficam disponíveis só para quem tem cadastro. É
              grátis e rápido.
            </p>
            <Link to="/cadastro" className="btn btn-primario">
              <span>Criar minha conta</span>
            </Link>
          </Cartao>
        </section>
      )}
    </div>
  );
}
