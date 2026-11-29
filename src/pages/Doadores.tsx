import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Avatar } from "../components/Avatar";
import { useComprovante } from "../components/Comprovante";
import { useFotoItem } from "../components/ImagemPrivada";
import { useToast } from "../components/Toast";
import {
  Area,
  Botao,
  Campo,
  ErroCarga,
  Janela,
  Selo,
  Skeleton,
  Vazio,
  msgDe,
  useCarregar,
} from "../components/ui";
import { api } from "../lib/api";
import {
  acaoHistorico,
  data,
  dataSimples,
  dinheiro,
  resumoDoacao,
  statusDoacao,
} from "../lib/format";
import type { DoadorFicha } from "../types";

/** Lista de doadores e a ficha de cada um (sem CPF: o número nem existe no banco). */
export default function Doadores() {
  const [params, setParams] = useSearchParams();
  const verId = Number(params.get("ver")) || null;
  return verId ? (
    <Ficha id={verId} voltar={() => setParams({})} />
  ) : (
    <Lista abrir={(id) => setParams({ ver: String(id) })} />
  );
}

function Lista({ abrir }: { abrir: (id: number) => void }) {
  const [busca, setBusca] = useState("");
  const [termo, setTermo] = useState("");
  const [pagina, setPagina] = useState(0);
  const lista = useCarregar(
    () => api.doadores(termo || undefined, pagina),
    [termo, pagina],
  );
  return (
    <div className="pagina">
      <div className="cabeca">
        <div>
          <h1>Doadores</h1>
          <p className="suave">
            Quem já se cadastrou. Abra a ficha para ver o histórico, ou bloquear
            uma conta em caso de abuso.
          </p>
        </div>
      </div>
      <form
        className="filtros"
        onSubmit={(e) => {
          e.preventDefault();
          setTermo(busca.trim());
          setPagina(0);
        }}
      >
        <div className="filtro-campo">
          <Campo
            label="Buscar por nome"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>
        <div className="filtro-campo">
          <Botao type="submit" variante="suave">
            Buscar
          </Botao>
        </div>
      </form>
      {lista.carregando ? (
        <Skeleton h={240} />
      ) : lista.erro ? (
        <ErroCarga erro={lista.erro} tentar={lista.recarregar} />
      ) : !lista.dados || lista.dados.conteudo.length === 0 ? (
        <Vazio
          titulo="Nenhum doador encontrado"
          texto="Mude a busca ou aguarde novos cadastros."
        />
      ) : (
        <>
          <ul className="lista-cartoes">
            {lista.dados.conteudo.map((d) => (
              <li key={d.id} className="linha-doacao">
                <Avatar nome={d.nome} fotoUrl={d.fotoUrl} tamanho={44} />
                <div className="ld-principal">
                  <b>{d.nome}</b>
                  <small>Cadastro em {data(d.dataCadastro)}</small>
                </div>
                {d.bloqueado && <Selo cor="red">Bloqueado</Selo>}
                {!d.emailVerificado && (
                  <Selo cor="amber">Email não confirmado</Selo>
                )}
                <Botao variante="suave" pequeno onClick={() => abrir(d.id)}>
                  Ver ficha
                </Botao>
              </li>
            ))}
          </ul>
          {lista.dados.totalPaginas > 1 && (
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
                Página {pagina + 1} de {lista.dados.totalPaginas}
              </span>
              <Botao
                variante="suave"
                pequeno
                disabled={pagina + 1 >= lista.dados.totalPaginas}
                onClick={() => setPagina(pagina + 1)}
              >
                Próxima
              </Botao>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Ficha({ id, voltar }: { id: number; voltar: () => void }) {
  const toast = useToast();
  const ficha = useCarregar(() => api.doador(id), [id]);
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
  const [bloquear, setBloquear] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [erroMotivo, setErroMotivo] = useState("");
  const [agindo, setAgindo] = useState(false);

  const aplicar = (f: DoadorFicha) => ficha.setDados(f);

  const confirmarBloqueio = async () => {
    if (motivo.trim().length < 5) {
      setErroMotivo("Explique o motivo em poucas palavras (mínimo 5 letras).");
      return;
    }
    setAgindo(true);
    try {
      aplicar(await api.bloquearDoador(id, motivo.trim()));
      setBloquear(false);
      toast("Conta bloqueada.", "ok");
    } catch (e) {
      setErroMotivo(msgDe(e));
    } finally {
      setAgindo(false);
    }
  };
  const desbloquear = async () => {
    setAgindo(true);
    try {
      aplicar(await api.desbloquearDoador(id));
      toast("Conta desbloqueada.", "ok");
    } catch (e) {
      toast(msgDe(e), "erro");
    } finally {
      setAgindo(false);
    }
  };

  if (ficha.carregando)
    return (
      <div className="pagina">
        <Skeleton h={320} />
      </div>
    );
  if (ficha.erro || !ficha.dados)
    return (
      <div className="pagina">
        {ficha.erro && (
          <ErroCarga erro={ficha.erro} tentar={ficha.recarregar} />
        )}
      </div>
    );
  const f = ficha.dados;

  return (
    <div className="pagina estreita larga-md">
      <Link
        to="/painel/doadores"
        className="btn btn-fantasma btn-sm"
        onClick={(e) => {
          e.preventDefault();
          voltar();
        }}
      >
        <span>Voltar para a lista</span>
      </Link>
      <div className="painel-caixa">
        <div className="foto-perfil">
          <Avatar nome={f.nome} fotoUrl={f.fotoUrl} tamanho={72} />
          <div>
            <h1 style={{ margin: 0 }}>{f.nome}</h1>
            {(f.email || f.telefone) && (
              <p className="suave" style={{ margin: 0 }}>
                {[f.email, f.telefone].filter(Boolean).join(" · ")}
              </p>
            )}
            <p className="suave" style={{ margin: 0 }}>
              Cadastro em {data(f.dataCadastro)}
            </p>
          </div>
        </div>
        <div className="linha-botoes">
          {f.emailVerificado ? (
            <Selo cor="green">Email confirmado</Selo>
          ) : (
            <Selo cor="amber">Email não confirmado</Selo>
          )}
          {f.cpfInformado ? (
            <Selo cor="green">CPF informado</Selo>
          ) : (
            <Selo cor="amber">CPF pendente</Selo>
          )}
          {f.bloqueado && <Selo cor="red">Conta bloqueada</Selo>}
        </div>
      </div>

      <div className="resumo">
        <div className="cartao stat">
          <small>Confirmadas</small>
          <b>{f.confirmadas}</b>
        </div>
        <div className="cartao stat">
          <small>Aguardando</small>
          <b>{f.aguardando}</b>
        </div>
        <div className="cartao stat">
          <small>Recusadas</small>
          <b>{f.recusadas}</b>
        </div>
        <div className="cartao stat">
          <small>Não recebidas</small>
          <b>{f.naoRecebidas}</b>
        </div>
        <div className="cartao stat">
          <small>Total em dinheiro</small>
          <b>{dinheiro(f.totalEmDinheiro)}</b>
        </div>
      </div>

      <div className="painel-caixa zona-perigo">
        <h2>{f.bloqueado ? "Conta bloqueada" : "Bloquear conta"}</h2>
        {f.bloqueado ? (
          <>
            <p className="suave">
              Motivo: {f.motivoBloqueio ?? "não informado"}
              {f.bloqueadoEm ? ` (em ${data(f.bloqueadoEm)})` : ""}
            </p>
            <Botao variante="suave" carregando={agindo} onClick={desbloquear}>
              Desbloquear
            </Botao>
          </>
        ) : (
          <>
            <p className="suave">
              Use em caso de fraude ou abuso. A pessoa não consegue mais entrar
              nem registrar doações, e o CPF dela continua barrado mesmo se ela
              excluir a conta. Fica tudo registrado no histórico.
            </p>
            <Botao
              variante="perigo"
              onClick={() => {
                setMotivo("");
                setErroMotivo("");
                setBloquear(true);
              }}
            >
              Bloquear conta
            </Botao>
          </>
        )}
      </div>

      <h2 className="secao-titulo">Doações recentes</h2>
      {f.doacoesRecentes.length === 0 ? (
        <Vazio titulo="Nenhuma doação ainda" />
      ) : (
        <ul className="lista-cartoes">
          {f.doacoesRecentes.map((d) => (
            <li key={d.id} className="linha-doacao">
              <div className="ld-principal">
                <b>{resumoDoacao(d)}</b>
                <small>
                  {d.categoria} · {data(d.dataDoacao)}
                  {d.validade ? ` · validade ${dataSimples(d.validade)}` : ""}
                </small>
                {d.motivoRecusa && (
                  <small className="erro">
                    Motivo da recusa: {d.motivoRecusa}
                  </small>
                )}
              </div>
              <Selo cor={statusDoacao[d.status].cor}>
                {statusDoacao[d.status].rotulo}
              </Selo>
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
            </li>
          ))}
        </ul>
      )}

      <h2 className="secao-titulo">Histórico</h2>
      {f.historico.length === 0 ? (
        <p className="suave">Nada registrado ainda.</p>
      ) : (
        <ul className="lista-cartoes">
          {f.historico.map((e, i) => (
            <li key={i} className="linha-doacao">
              <div className="ld-principal">
                <b>{acaoHistorico[e.acao] ?? e.acao}</b>
                {e.detalhe && <small>{e.detalhe}</small>}
              </div>
              <small className="suave">{data(e.criadoEm)}</small>
            </li>
          ))}
        </ul>
      )}

      {janelaComprovante}
      {janelaFoto}
      <Janela
        aberta={bloquear}
        titulo="Bloquear esta conta?"
        onFechar={() => setBloquear(false)}
      >
        <p>Escreva o motivo. Ele fica no histórico para consulta.</p>
        <Area
          label="Motivo"
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          maxLength={255}
          rows={3}
          erro={erroMotivo}
        />
        <div className="linha-botoes">
          <Botao variante="suave" onClick={() => setBloquear(false)}>
            Voltar
          </Botao>
          <Botao
            variante="perigo"
            carregando={agindo}
            onClick={confirmarBloqueio}
          >
            Bloquear
          </Botao>
        </div>
      </Janela>
    </div>
  );
}
