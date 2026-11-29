import { useRef, useState, type FormEvent } from "react";
import { ProgressoItem } from "../components/Progresso";
import { useToast } from "../components/Toast";
import {
  Anel,
  Area,
  Botao,
  Campo,
  Cartao,
  CartoesSkeleton,
  ErroCarga,
  Janela,
  Selo,
  Seletor,
  Vazio,
  errosDe,
  msgDe,
  useCarregar,
} from "../components/ui";
import { api, urlImagem } from "../lib/api";
import { dinheiro, paraNumero, statusItem } from "../lib/format";
import { validarFoto } from "../lib/validators";
import type { ItemFalta } from "../types";

interface Form {
  id?: number;
  categoriaId: string;
  titulo: string;
  descricao: string;
  meta: string;
  unidade: string;
  valorEstimado: string;
  metaValor: string;
}
const vazio: Form = {
  categoriaId: "",
  titulo: "",
  descricao: "",
  meta: "",
  unidade: "",
  valorEstimado: "",
  metaValor: "",
};

const aVirgula = (n: number) => String(n).replace(".", ",");
const arredonda = (n: number) => Math.round(n * 100) / 100;

export default function GerenciarEstante() {
  const toast = useToast();
  const itens = useCarregar(() => api.itens(), []);
  const categorias = useCarregar(() => api.categorias(), []);
  const [form, setForm] = useState<Form | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [salvando, setSalvando] = useState(false);
  const [remover, setRemover] = useState<ItemFalta | null>(null);
  // foto opcional do produto: arquivo novo escolhido, foto atual (ao editar) e se a responsável quer tirá-la
  const [foto, setFoto] = useState<File | null>(null);
  const [fotoAtual, setFotoAtual] = useState<string | null>(null);
  const [tirarFoto, setTirarFoto] = useState(false);
  const entradaFoto = useRef<HTMLInputElement>(null);

  const limparFoto = (atual: string | null) => {
    setFoto(null);
    setTirarFoto(false);
    setFotoAtual(atual);
  };
  const novo = () => {
    setErros({});
    limparFoto(null);
    setForm({ ...vazio });
  };
  const editar = (i: ItemFalta) => {
    setErros({});
    limparFoto(i.fotoUrl);
    // se a meta em dinheiro é só quantidade x valor estimado, deixamos o campo em branco para continuar calculando sozinha
    const automatica =
      i.valorEstimado != null ? arredonda(i.meta * i.valorEstimado) : null;
    const manual =
      i.unidade !== "R$" && i.metaValor != null && i.metaValor !== automatica;
    setForm({
      id: i.id,
      categoriaId: String(i.categoriaId),
      titulo: i.titulo,
      descricao: i.descricao ?? "",
      meta: aVirgula(i.meta),
      unidade: i.unidade,
      valorEstimado: i.valorEstimado != null ? aVirgula(i.valorEstimado) : "",
      metaValor: manual ? aVirgula(i.metaValor!) : "",
    });
  };

  const escolherFoto = (arq: File | null) => {
    if (!arq) {
      setFoto(null);
      return;
    }
    const m = validarFoto(arq);
    if (m) {
      setErros((e) => ({ ...e, foto: m }));
      setFoto(null);
      if (entradaFoto.current) entradaFoto.current.value = "";
      return;
    }
    setErros((e) => {
      const { foto: _f, ...resto } = e;
      return resto;
    });
    setFoto(arq);
    setTirarFoto(false);
  };

  const escolherCategoria = (id: string) => {
    const c = categorias.dados?.find((x) => String(x.id) === id);
    setForm(
      (f) =>
        f && {
          ...f,
          categoriaId: id,
          unidade: c ? c.unidadePadrao : "",
          valorEstimado: "",
          metaValor: "",
        },
    );
  };

  const emDinheiro = form?.unidade === "R$";
  const metaNum = form ? paraNumero(form.meta) : NaN;
  const estimadoNum = form ? paraNumero(form.valorEstimado) : NaN;
  const calculada =
    !emDinheiro && metaNum > 0 && estimadoNum > 0 && !form?.metaValor.trim()
      ? arredonda(metaNum * estimadoNum)
      : null;

  const salvar = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!form) return;
    const c: Record<string, string> = {};
    if (!form.id && !form.categoriaId) c.categoriaId = "Escolha a categoria.";
    if (!form.titulo.trim()) c.titulo = "Informe o nome do produto.";
    if (!(metaNum > 0))
      c.meta = emDinheiro
        ? "A meta deve ser maior que zero."
        : "A quantidade deve ser maior que zero.";
    if (!emDinheiro && form.valorEstimado.trim() && !(estimadoNum > 0))
      c.valorEstimado = "Informe um valor maior que zero.";
    const alvo = paraNumero(form.metaValor);
    if (!emDinheiro && form.metaValor.trim() && !(alvo > 0))
      c.metaValor = "Informe um valor maior que zero.";
    setErros(c);
    if (Object.keys(c).length) return;
    setSalvando(true);
    try {
      const base = {
        titulo: form.titulo.trim(),
        descricao: form.descricao.trim() || undefined,
        meta: metaNum,
        valorEstimado: !emDinheiro && estimadoNum > 0 ? estimadoNum : undefined,
        metaValor: !emDinheiro && alvo > 0 ? alvo : undefined,
      };
      const salvo = form.id
        ? await api.editarItem(form.id, base)
        : await api.criarItem({
            ...base,
            categoriaId: Number(form.categoriaId),
            unidade: form.unidade,
          });
      let avisoFoto = "";
      try {
        if (foto) await api.fotoItem(salvo.id, foto);
        else if (tirarFoto && fotoAtual) await api.removerFotoItem(salvo.id);
      } catch (e) {
        avisoFoto = ` Mas a foto não foi enviada: ${msgDe(e)}`;
      }
      if (avisoFoto)
        toast(
          (form.id
            ? "Necessidade atualizada."
            : "Necessidade adicionada à estante.") + avisoFoto,
          "erro",
        );
      else
        toast(
          form.id
            ? "Necessidade atualizada."
            : "Necessidade adicionada à estante.",
          "ok",
        );
      setForm(null);
      itens.recarregar();
    } catch (e) {
      setErros({ ...errosDe(e), geral: msgDe(e) });
    } finally {
      setSalvando(false);
    }
  };

  const alternar = async (i: ItemFalta) => {
    try {
      await (i.status === "ENCERRADO"
        ? api.reabrirItem(i.id)
        : api.encerrarItem(i.id));
      itens.recarregar();
    } catch (e) {
      toast(msgDe(e), "erro");
    }
  };
  const confirmarRemocao = async () => {
    if (!remover) return;
    setSalvando(true);
    try {
      await api.removerItem(remover.id);
      toast("Necessidade removida.", "ok");
      setRemover(null);
      itens.recarregar();
    } catch (e) {
      toast(msgDe(e), "erro");
      setRemover(null);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="pagina">
      <div className="cabeca">
        <div>
          <h1>Estante de necessidades</h1>
          <p className="suave">
            O que a casa precisa, com quantidade e meta de dinheiro. O progresso
            é calculado pelo servidor e só conta doações confirmadas.
          </p>
        </div>
        <Botao onClick={novo}>Nova necessidade</Botao>
      </div>

      {itens.carregando ? (
        <CartoesSkeleton n={3} />
      ) : itens.erro ? (
        <ErroCarga erro={itens.erro} tentar={itens.recarregar} />
      ) : (itens.dados ?? []).length === 0 ? (
        <Vazio
          titulo="A estante está vazia"
          texto="Adicione a primeira necessidade da casa."
        >
          <Botao onClick={novo}>Nova necessidade</Botao>
        </Vazio>
      ) : (
        <div className="grade">
          {itens.dados!.map((i) => (
            <Cartao key={i.id} className="item" inclinar={false}>
              <div className="item-topo">
                <Anel pct={i.percentual} tamanho={72} />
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
                <Botao variante="suave" pequeno onClick={() => editar(i)}>
                  Editar
                </Botao>
                <Botao variante="fantasma" pequeno onClick={() => alternar(i)}>
                  {i.status === "ENCERRADO" ? "Reabrir" : "Encerrar"}
                </Botao>
                <Botao variante="perigo" pequeno onClick={() => setRemover(i)}>
                  Remover
                </Botao>
              </div>
            </Cartao>
          ))}
        </div>
      )}

      <Janela
        aberta={!!form}
        titulo={form?.id ? "Editar necessidade" : "Nova necessidade"}
        onFechar={() => setForm(null)}
      >
        {form && (
          <form onSubmit={salvar} noValidate>
            {!form.id && (
              <Seletor
                label="Categoria"
                value={form.categoriaId}
                onChange={(e) => escolherCategoria(e.target.value)}
                erro={erros.categoriaId}
              >
                <option value="">Escolha…</option>
                {categorias.dados?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </Seletor>
            )}
            <Campo
              label="Produto"
              value={form.titulo}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
              erro={erros.titulo}
              maxLength={120}
              placeholder={
                emDinheiro ? "Ex.: Castração das gatas" : "Ex.: Vermífugo"
              }
            />
            <Area
              label="Descrição (opcional)"
              rows={3}
              value={form.descricao}
              onChange={(e) => setForm({ ...form, descricao: e.target.value })}
              maxLength={1000}
            />
            {!emDinheiro && (
              <div className={`campo ${erros.foto ? "tem-erro" : ""}`}>
                <label htmlFor="foto-item">Foto do produto (opcional)</label>
                {fotoAtual && !tirarFoto && !foto && (
                  <img
                    className="item-foto"
                    src={urlImagem(fotoAtual)}
                    alt="Foto atual do produto"
                  />
                )}
                <input
                  id="foto-item"
                  ref={entradaFoto}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => escolherFoto(e.target.files?.[0] ?? null)}
                />
                <small>
                  {foto
                    ? `Selecionada: ${foto.name}`
                    : "JPG, PNG ou WEBP, até 5 MB. Ajuda o doador a reconhecer o produto (remédios, suplementos, brinquedos...)."}
                </small>
                {fotoAtual && !foto && (
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={tirarFoto}
                      onChange={(e) => setTirarFoto(e.target.checked)}
                    />{" "}
                    Remover a foto atual
                  </label>
                )}
                {erros.foto && (
                  <small className="erro" role="alert">
                    {erros.foto}
                  </small>
                )}
              </div>
            )}
            <Campo
              label={
                emDinheiro
                  ? "Meta em dinheiro (R$)"
                  : `Quantidade necessária${form.unidade ? ` (${form.unidade})` : ""}`
              }
              inputMode="decimal"
              value={form.meta}
              onChange={(e) => setForm({ ...form, meta: e.target.value })}
              erro={erros.meta}
              dica={
                form.id
                  ? undefined
                  : emDinheiro
                    ? "Quanto a casa precisa arrecadar."
                    : "A unidade segue a categoria escolhida."
              }
            />
            {form.unidade && !emDinheiro && (
              <>
                <Campo
                  label={`Valor estimado por ${form.unidade} (R$, opcional)`}
                  inputMode="decimal"
                  value={form.valorEstimado}
                  onChange={(e) =>
                    setForm({ ...form, valorEstimado: e.target.value })
                  }
                  erro={erros.valorEstimado}
                  placeholder="10,00"
                />
                <Campo
                  label="Meta de arrecadação em dinheiro (R$, opcional)"
                  inputMode="decimal"
                  value={form.metaValor}
                  onChange={(e) =>
                    setForm({ ...form, metaValor: e.target.value })
                  }
                  erro={erros.metaValor}
                  dica={
                    calculada != null
                      ? `Em branco, a meta será ${dinheiro(calculada)} (quantidade vezes valor estimado).`
                      : "Deixe em branco para calcular pela quantidade e pelo valor estimado. Sem meta, o produto só recebe doação de unidades."
                  }
                />
              </>
            )}
            {erros.geral &&
              !erros.titulo &&
              !erros.meta &&
              !erros.categoriaId && (
                <div className="alerta alerta-erro" role="alert">
                  {erros.geral}
                </div>
              )}
            <div className="linha-botoes">
              <Botao
                type="button"
                variante="suave"
                onClick={() => setForm(null)}
              >
                Cancelar
              </Botao>
              <Botao type="submit" carregando={salvando}>
                Salvar
              </Botao>
            </div>
          </form>
        )}
      </Janela>
      <Janela
        aberta={!!remover}
        titulo="Remover necessidade?"
        onFechar={() => setRemover(null)}
      >
        <p>
          “{remover?.titulo}” sai da estante. Se já existirem doações ligadas a
          ela, o sistema vai pedir para <b>encerrar</b> em vez de remover.
        </p>
        <div className="linha-botoes">
          <Botao variante="suave" onClick={() => setRemover(null)}>
            Cancelar
          </Botao>
          <Botao
            variante="perigo"
            carregando={salvando}
            onClick={confirmarRemocao}
          >
            Remover
          </Botao>
        </div>
      </Janela>
    </div>
  );
}
