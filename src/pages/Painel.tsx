import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useToast } from "../components/Toast";
import {
  Aparecer,
  Area,
  Barra,
  Botao,
  Campo,
  Cartao,
  CartoesSkeleton,
  Contar,
  ErroCarga,
  Janela,
  Selo,
  Seletor,
  Skeleton,
  Vazio,
  msgDe,
  useCarregar,
} from "../components/ui";
import { api } from "../lib/api";
import { useComprovante } from "../components/Comprovante";
import { useFotoItem } from "../components/ImagemPrivada";
import { ProgressoItem } from "../components/Progresso";
import {
  data,
  dataSimples,
  dinheiro,
  estadoConservacao,
  qtd,
  paraNumero,
  resumoDoacao,
  statusDoacao,
} from "../lib/format";
import type { Doacao } from "../types";

export default function Painel() {
  const toast = useToast();
  const resumo = useCarregar(() => api.resumo(), []);
  const categorias = useCarregar(() => api.categorias(), []);
  const [status, setStatus] = useState("");
  const [cat, setCat] = useState("");
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(0);
  const tituloDoacoes = useRef<HTMLHeadingElement>(null);
  // depois de tratar uma doação pendente, o filtro volta para "Todas"
  const voltarParaTodas = () => {
    setStatus("");
    setPagina(0);
  };
  const irParaDoacoes = () =>
    window.setTimeout(
      () =>
        tituloDoacoes.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        }),
      60,
    );
  const lista = useCarregar(
    () =>
      api.doacoesResp({
        status: status || undefined,
        categoriaId: cat ? Number(cat) : undefined,
        pagina,
      }),
    [status, cat, pagina],
  );

  const [alvo, setAlvo] = useState<Doacao | null>(null);
  const [ajuste, setAjuste] = useState("");
  const [erroAjuste, setErroAjuste] = useState("");
  const [negar, setNegar] = useState<Doacao | null>(null);
  const [agindo, setAgindo] = useState(false);
  const {
    abrir: verComprovante,
    abrindo,
    janela: janelaComprovante,
  } = useComprovante();
  const {
    abrir: verFoto,
    abrindo: abrindoFoto,
    janela: janelaFoto,
  } = useFotoItem();

  const [recusar, setRecusar] = useState<Doacao | null>(null);
  const [motivo, setMotivo] = useState("");
  const [erroMotivo, setErroMotivo] = useState("");
  const hoje = new Date();
  const [mesRel, setMesRel] = useState(
    String(hoje.getMonth() === 0 ? 12 : hoje.getMonth()),
  );
  const [anoRel, setAnoRel] = useState(
    String(hoje.getMonth() === 0 ? hoje.getFullYear() - 1 : hoje.getFullYear()),
  );
  const [baixando, setBaixando] = useState(false);

  const recusarProduto = async () => {
    if (!recusar) return;
    if (motivo.trim().length < 5) {
      setErroMotivo("Explique o motivo em poucas palavras (mínimo 5 letras).");
      return;
    }
    setAgindo(true);
    try {
      await api.recusar(recusar.id, motivo.trim());
      toast("Produto recusado. O doador foi avisado.", "ok");
      setRecusar(null);
      voltarParaTodas();
      lista.recarregar();
      resumo.recarregar();
    } catch (e) {
      setErroMotivo(msgDe(e));
      lista.recarregar();
    } finally {
      setAgindo(false);
    }
  };
  const baixarRelatorio = async () => {
    setBaixando(true);
    try {
      const url = await api.baixarRelatorio(Number(anoRel), Number(mesRel));
      const a = document.createElement("a");
      a.href = url;
      a.download = `relatorio-incentiva-pet-${anoRel}-${mesRel.padStart(2, "0")}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (e) {
      toast(msgDe(e), "erro");
    } finally {
      setBaixando(false);
    }
  };

  const abrirConfirmar = (d: Doacao) => {
    setAlvo(d);
    setAjuste("");
    setErroAjuste("");
  };
  const confirmar = async () => {
    if (!alvo) return;
    const dinheiroDoc = alvo.valor != null;
    let corpo: { valor?: number; quantidade?: number } | undefined;
    if (ajuste.trim()) {
      const n = paraNumero(ajuste);
      if (!(n > 0)) {
        setErroAjuste("Informe um número maior que zero.");
        return;
      }
      corpo = dinheiroDoc ? { valor: n } : { quantidade: n };
    }
    setAgindo(true);
    try {
      await api.confirmar(alvo.id, corpo);
      toast("Doação confirmada! A meta foi atualizada.", "ok");
      setAlvo(null);
      voltarParaTodas();
      lista.recarregar();
      resumo.recarregar();
    } catch (e) {
      setErroAjuste(msgDe(e));
      lista.recarregar();
    } finally {
      setAgindo(false);
    }
  };
  const marcarNaoRecebida = async () => {
    if (!negar) return;
    setAgindo(true);
    try {
      await api.naoRecebida(negar.id);
      toast("Marcada como não recebida.", "ok");
      setNegar(null);
      voltarParaTodas();
      lista.recarregar();
      resumo.recarregar();
    } catch (e) {
      toast(msgDe(e), "erro");
      setNegar(null);
      lista.recarregar();
    } finally {
      setAgindo(false);
    }
  };

  const linhas = (lista.dados?.conteudo ?? []).filter((d) => {
    const q = busca.trim().toLowerCase();
    return (
      !q ||
      (d.doadorNome ?? "").toLowerCase().includes(q) ||
      (d.itemTitulo ?? "").toLowerCase().includes(q) ||
      (d.descricaoItem ?? "").toLowerCase().includes(q)
    );
  });
  const maior = Math.max(
    1,
    ...(resumo.dados?.totais ?? []).map((t) => t.totalConfirmado),
  );

  return (
    <div className="pagina">
      <div className="cabeca">
        <div>
          <h1>Painel da casa</h1>
          <p className="suave">
            Confira as doações registradas. Só o que você confirma entra nos
            totais e nas metas.
          </p>
        </div>
        <Link to="/painel/externa" className="btn btn-suave">
          <span>Registrar doação recebida fora do site</span>
        </Link>
      </div>

      {resumo.carregando ? (
        <CartoesSkeleton n={3} h={120} />
      ) : resumo.erro ? (
        <ErroCarga erro={resumo.erro} tentar={resumo.recarregar} />
      ) : (
        resumo.dados && (
          <>
            <div className="resumo">
              <Aparecer>
                <Cartao className="stat destaque">
                  <small>Aguardando sua conferência</small>
                  <b>
                    <Contar
                      valor={resumo.dados.aguardandoConferencia}
                      formato={(n) => Math.round(n).toString()}
                    />
                  </b>
                  <button
                    className="btn btn-sm"
                    onClick={() => {
                      setStatus("REGISTRADA");
                      setPagina(0);
                      irParaDoacoes();
                    }}
                  >
                    Ver só as pendentes
                  </button>
                </Cartao>
              </Aparecer>
              {resumo.dados.totais.map((t) => (
                <Aparecer key={t.categoriaId + t.unidade}>
                  <Cartao className="stat">
                    <small>{t.categoria}</small>
                    <b>
                      <Contar
                        valor={t.totalConfirmado}
                        formato={(n) =>
                          t.unidade === "R$"
                            ? dinheiro(n)
                            : qtd(Math.round(n * 10) / 10, t.unidade)
                        }
                      />
                    </b>
                    <Barra
                      pct={Math.round((t.totalConfirmado / maior) * 100)}
                    />
                  </Cartao>
                </Aparecer>
              ))}
            </div>
            <h2 className="secao-titulo">Andamento das necessidades</h2>
            <p className="suave pequeno">
              Só doações confirmadas por você entram nestas barras. Dinheiro
              arrecadado e unidades recebidas são contados separadamente.
            </p>
            {resumo.dados.necessidades.length === 0 ? (
              <Vazio
                titulo="Nenhuma necessidade cadastrada"
                texto="Cadastre na Estante o que a casa precisa."
              />
            ) : (
              <div className="necessidades">
                {resumo.dados.necessidades.map((i) => (
                  <Cartao key={i.id} className="necessidade">
                    <b>{i.titulo}</b>
                    <small className="suave">{i.categoria}</small>
                    <ProgressoItem i={i} />
                  </Cartao>
                ))}
              </div>
            )}
          </>
        )
      )}

      <h2 className="secao-titulo ancora" ref={tituloDoacoes}>
        Doações
      </h2>
      <div className="filtros">
        <div className="filtro-campo">
          <Seletor
            label="Situação"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPagina(0);
            }}
          >
            <option value="">Todas</option>
            <option value="REGISTRADA">Aguardando conferência</option>
            <option value="CONFIRMADA">Confirmadas</option>
            <option value="NAO_RECEBIDA">Não recebidas</option>
            <option value="RECUSADA">Recusadas</option>
          </Seletor>
        </div>
        <div className="filtro-campo">
          <Seletor
            label="Categoria"
            value={cat}
            onChange={(e) => {
              setCat(e.target.value);
              setPagina(0);
            }}
          >
            <option value="">Todas</option>
            {categorias.dados?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </Seletor>
        </div>
        <div className="filtro-campo">
          <Campo
            label="Buscar nesta página"
            placeholder="Doador ou produto"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>
      </div>

      {lista.carregando ? (
        <Skeleton h={260} />
      ) : lista.erro ? (
        <ErroCarga erro={lista.erro} tentar={lista.recarregar} />
      ) : linhas.length === 0 ? (
        <Vazio
          titulo="Nenhuma doação por aqui"
          texto="Mude os filtros ou aguarde novos registros dos doadores."
        />
      ) : (
        <>
          <div className="tabela-wrap">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Doador(a)</th>
                  <th>O que foi doado</th>
                  <th>Situação</th>
                  <th>
                    <span className="so-leitor">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {linhas.map((d) => (
                  <tr key={d.id}>
                    <td data-r="Data">{data(d.dataDoacao)}</td>
                    <td data-r="Doador(a)">
                      {d.doadorId ? (
                        <Link to={`/painel/doadores?ver=${d.doadorId}`}>
                          {d.doadorNome ?? "Ver doador"}
                        </Link>
                      ) : (
                        (d.doadorNome ?? "Não informado")
                      )}
                    </td>
                    <td data-r="Doação">
                      <b>{resumoDoacao(d)}</b>
                      <small className="bloco suave">
                        {d.avulsa ? (
                          <Selo cor="teal">Avulsa</Selo>
                        ) : (
                          (d.itemTitulo ?? "Doação livre")
                        )}{" "}
                        · {d.categoria}
                      </small>
                      {d.estadoConservacao && (
                        <small className="bloco suave">
                          Estado: {estadoConservacao[d.estadoConservacao]}
                        </small>
                      )}
                      {d.validade && (
                        <small className="bloco suave">
                          Validade: {dataSimples(d.validade)}
                        </small>
                      )}
                      {d.motivoRecusa && (
                        <small className="bloco suave">
                          Motivo da recusa: {d.motivoRecusa}
                        </small>
                      )}
                    </td>
                    <td data-r="Situação">
                      <Selo cor={statusDoacao[d.status].cor}>
                        {statusDoacao[d.status].rotulo}
                      </Selo>
                    </td>
                    <td className="col-acoes">
                      <div className="acoes">
                        {d.temFotoItem && (
                          <Botao
                            variante="fantasma"
                            pequeno
                            carregando={abrindoFoto === d.id}
                            onClick={() => verFoto(d.id)}
                          >
                            Foto do item
                          </Botao>
                        )}
                        {d.temComprovante && (
                          <Botao
                            variante="fantasma"
                            pequeno
                            carregando={abrindo === d.id}
                            onClick={() => verComprovante(d.id)}
                          >
                            Comprovante
                          </Botao>
                        )}
                        {d.status === "REGISTRADA" && (
                          <>
                            <Botao pequeno onClick={() => abrirConfirmar(d)}>
                              Confirmar
                            </Botao>
                            {d.valor == null && (
                              <Botao
                                variante="perigo"
                                pequeno
                                onClick={() => {
                                  setRecusar(d);
                                  setMotivo("");
                                  setErroMotivo("");
                                }}
                              >
                                Recusar
                              </Botao>
                            )}
                            <Botao
                              variante="perigo"
                              pequeno
                              onClick={() => setNegar(d)}
                            >
                              Não recebida
                            </Botao>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {(lista.dados?.totalPaginas ?? 0) > 1 && (
            <div className="paginacao">
              <Botao
                variante="suave"
                pequeno
                disabled={pagina === 0}
                onClick={() => setPagina(pagina - 1)}
              >
                Anterior
              </Botao>
              <span>
                Página {pagina + 1} de {lista.dados!.totalPaginas}
              </span>
              <Botao
                variante="suave"
                pequeno
                disabled={pagina + 1 >= lista.dados!.totalPaginas}
                onClick={() => setPagina(pagina + 1)}
              >
                Próxima
              </Botao>
            </div>
          )}
        </>
      )}

      <h2 className="secao-titulo">Relatório mensal</h2>
      <div className="filtros">
        <div className="filtro-campo">
          <Seletor
            label="Mês"
            value={mesRel}
            onChange={(e) => setMesRel(e.target.value)}
          >
            {[
              "Janeiro",
              "Fevereiro",
              "Março",
              "Abril",
              "Maio",
              "Junho",
              "Julho",
              "Agosto",
              "Setembro",
              "Outubro",
              "Novembro",
              "Dezembro",
            ].map((n, i) => (
              <option key={n} value={i + 1}>
                {n}
              </option>
            ))}
          </Seletor>
        </div>
        <div className="filtro-campo">
          <Campo
            label="Ano"
            inputMode="numeric"
            maxLength={4}
            value={anoRel}
            onChange={(e) => setAnoRel(e.target.value.replace(/\D/g, ""))}
          />
        </div>
        <div className="filtro-campo">
          <Botao
            variante="suave"
            carregando={baixando}
            disabled={anoRel.length !== 4}
            onClick={baixarRelatorio}
          >
            Baixar PDF
          </Botao>
        </div>
      </div>
      <p className="suave pequeno">
        Todo dia 1 o relatório do mês anterior também chega por email.
      </p>

      {janelaComprovante}
      {janelaFoto}
      <Janela
        aberta={!!recusar}
        titulo="Recusar produto?"
        onFechar={() => setRecusar(null)}
      >
        {recusar && (
          <>
            <p>
              Use quando o produto não pode ser aceito (vencido, estragado, fora
              do que a casa precisa). O motivo fica no histórico e o doador
              recebe um aviso.
            </p>
            <Area
              label="Motivo"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              maxLength={255}
              rows={3}
              erro={erroMotivo}
            />
            <div className="linha-botoes">
              <Botao variante="suave" onClick={() => setRecusar(null)}>
                Voltar
              </Botao>
              <Botao
                variante="perigo"
                carregando={agindo}
                onClick={recusarProduto}
              >
                Recusar produto
              </Botao>
            </div>
          </>
        )}
      </Janela>
      <Janela
        aberta={!!alvo}
        titulo="Confirmar recebimento"
        onFechar={() => setAlvo(null)}
      >
        {alvo && (
          <>
            <p>
              Doação de <b>{alvo.doadorNome}</b>: <b>{resumoDoacao(alvo)}</b>.
              Ao confirmar, ela entra nos totais e na meta do produto.
            </p>
            <Campo
              label={
                alvo.valor != null
                  ? "Valor realmente recebido (R$), opcional"
                  : `Quantidade realmente recebida (${alvo.unidade}), opcional`
              }
              inputMode="decimal"
              placeholder="Deixe em branco se está correto"
              value={ajuste}
              onChange={(e) => setAjuste(e.target.value)}
              erro={erroAjuste}
            />
            <div className="linha-botoes">
              <Botao variante="suave" onClick={() => setAlvo(null)}>
                Cancelar
              </Botao>
              <Botao carregando={agindo} onClick={confirmar}>
                Confirmar
              </Botao>
            </div>
          </>
        )}
      </Janela>
      <Janela
        aberta={!!negar}
        titulo="Marcar como não recebida?"
        onFechar={() => setNegar(null)}
      >
        <p>
          Use quando o dinheiro ou o item não chegou. Depois disso a doação não
          pode ser alterada.
        </p>
        <div className="linha-botoes">
          <Botao variante="suave" onClick={() => setNegar(null)}>
            Voltar
          </Botao>
          <Botao
            variante="perigo"
            carregando={agindo}
            onClick={marcarNaoRecebida}
          >
            Marcar como não recebida
          </Botao>
        </div>
      </Janela>
    </div>
  );
}
