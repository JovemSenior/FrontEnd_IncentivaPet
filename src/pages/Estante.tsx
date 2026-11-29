import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../components/Auth";
import { Compartilhar } from "../components/Compartilhar";
import { ProgressoItem } from "../components/Progresso";
import {
  Aparecer,
  Anel,
  Cartao,
  CartoesSkeleton,
  ErroCarga,
  Selo,
  Vazio,
  useCarregar,
} from "../components/ui";
import { api, urlImagem } from "../lib/api";
import { dinheiro, progressoTexto, statusItem } from "../lib/format";

export default function Estante() {
  const { usuario } = useAuth();
  const itens = useCarregar(() => api.itens(), []);
  const casa = useCarregar(() => api.casaPublica(), []);
  const nomeCasa = casa.dados?.nome ?? "Gato Amarelo";
  const [cat, setCat] = useState<number | 0>(0);
  const [todos, setTodos] = useState(false);
  const doador = usuario?.tipo === "DOADOR";

  const categorias = useMemo(() => {
    const m = new Map<number, string>();
    itens.dados?.forEach((i) => m.set(i.categoriaId, i.categoria));
    return [...m.entries()];
  }, [itens.dados]);
  const lista = (itens.dados ?? []).filter(
    (i) =>
      (cat ? i.categoriaId === cat : true) &&
      (todos ? i.status !== "ENCERRADO" || !doador : i.podeAjudar),
  );

  return (
    <div className="pagina">
      <div className="cabeca">
        <div>
          <h1>Estante de necessidades</h1>
          <p className="suave">
            O que a casa Gato Amarelo precisa agora. Você pode doar só uma parte
            do que falta, e os números só contam doações já confirmadas pela
            responsável.
          </p>
        </div>
        {doador && (
          <Link to="/doar?tipo=avulsa" className="btn btn-suave">
            <span>Doar algo que tenho em casa</span>
          </Link>
        )}
        {usuario?.tipo === "RESPONSAVEL" && (
          <Link to="/painel/estante" className="btn btn-suave">
            <span>Gerenciar estante</span>
          </Link>
        )}
      </div>

      <div className="filtros" role="group" aria-label="Filtros">
        <button
          className={`chip ${cat === 0 ? "on" : ""}`}
          onClick={() => setCat(0)}
        >
          Todas
        </button>
        {categorias.map(([id, nome]) => (
          <button
            key={id}
            className={`chip ${cat === id ? "on" : ""}`}
            onClick={() => setCat(id)}
          >
            {nome}
          </button>
        ))}
        <label className="check pequeno empurra">
          <input
            type="checkbox"
            checked={todos}
            onChange={(e) => setTodos(e.target.checked)}
          />
          <span>Mostrar também os já atendidos</span>
        </label>
      </div>

      {itens.carregando ? (
        <CartoesSkeleton n={6} />
      ) : itens.erro ? (
        <ErroCarga erro={itens.erro} tentar={itens.recarregar} />
      ) : lista.length === 0 ? (
        <Vazio
          titulo="Nada em falta por aqui"
          texto="Quando a responsável cadastrar novas necessidades, elas aparecem nesta estante."
        />
      ) : (
        <div className="grade">
          {lista.map((i) => (
            <Aparecer key={i.id}>
              <Cartao className="item">
                <div className="item-topo">
                  <Anel pct={i.percentual} />
                  <div>
                    <Selo cor={statusItem[i.status].cor}>
                      {statusItem[i.status].rotulo}
                    </Selo>
                    <small className="suave bloco">{i.categoria}</small>
                  </div>
                </div>
                {i.fotoUrl && (
                  <img
                    className="item-foto"
                    src={urlImagem(i.fotoUrl)}
                    alt={`Foto de ${i.titulo}`}
                    loading="lazy"
                  />
                )}
                <h3>{i.titulo}</h3>
                {i.descricao && <p className="item-desc">{i.descricao}</p>}
                {i.valorEstimado != null && (
                  <small className="suave">
                    Valor estimado: {dinheiro(i.valorEstimado)} por {i.unidade}
                  </small>
                )}
                <ProgressoItem i={i} />
                <div className="linha-botoes">
                  <Compartilhar
                    pequeno
                    titulo={`${nomeCasa} precisa de ${i.titulo}`}
                    subtitulo={progressoTexto(i)}
                    foto={i.fotoUrl}
                    nomeCasa={nomeCasa}
                    mensagem={`A ${nomeCasa} precisa de ${i.titulo}.\n${progressoTexto(i)}.\n\nVeja como ajudar pelo Incentiva Pet:`}
                    link={`${window.location.origin}/`}
                    arquivo={`necessidade-${i.id}`}
                  />
                </div>
                {doador && (i.aceitaProduto || i.aceitaDinheiro) && (
                  <div className="linha-botoes item-acoes">
                    {i.aceitaProduto && (
                      <Link
                        to={`/doar?tipo=produto&item=${i.id}`}
                        className="btn btn-primario"
                      >
                        <span>Doar produto</span>
                      </Link>
                    )}
                    {i.aceitaDinheiro && (
                      <Link
                        to={`/doar?tipo=dinheiro&item=${i.id}`}
                        className={`btn ${i.aceitaProduto ? "btn-suave" : "btn-primario"}`}
                      >
                        <span>Contribuir em dinheiro</span>
                      </Link>
                    )}
                  </div>
                )}
              </Cartao>
            </Aparecer>
          ))}
        </div>
      )}
    </div>
  );
}
