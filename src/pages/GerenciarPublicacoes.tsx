import { useState, type FormEvent } from "react";
import {
  EditorFotos,
  aplicarFotos,
  fotosIntactas,
  type EstadoFotos,
} from "../components/Fotos";
import { useToast } from "../components/Toast";
import { PostCard } from "../components/PostCard";
import {
  Area,
  Botao,
  Campo,
  CartoesSkeleton,
  ErroCarga,
  Janela,
  Seletor,
  Vazio,
  errosDe,
  msgDe,
  useCarregar,
} from "../components/ui";
import { api } from "../lib/api";
import type { Publicacao } from "../types";

interface Form {
  id?: number;
  titulo: string;
  texto: string;
  animalId: string;
  fotos: Publicacao["fotos"];
}
const vazio: Form = { titulo: "", texto: "", animalId: "", fotos: [] };

export default function GerenciarPublicacoes() {
  const toast = useToast();
  const [pagina, setPagina] = useState(0);
  const lista = useCarregar(() => api.publicacoes(pagina, 8), [pagina]);
  const animais = useCarregar(() => api.animais(), []);
  const casa = useCarregar(() => api.casaPublica(), []);
  const [form, setForm] = useState<Form | null>(null);
  const [fotos, setFotos] = useState<EstadoFotos>(fotosIntactas);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [salvando, setSalvando] = useState(false);
  const [remover, setRemover] = useState<Publicacao | null>(null);

  const nova = () => {
    setErros({});
    setFotos(fotosIntactas);
    setForm({ ...vazio });
  };
  const editar = (p: Publicacao) => {
    setErros({});
    setFotos(fotosIntactas);
    setForm({
      id: p.id,
      titulo: p.titulo,
      texto: p.texto,
      animalId: p.animalId ? String(p.animalId) : "",
      fotos: p.fotos,
    });
  };

  const salvar = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!form) return;
    const c: Record<string, string> = {};
    if (!form.titulo.trim()) c.titulo = "Informe um título.";
    if (!form.texto.trim()) c.texto = "Escreva o texto da publicação.";
    setErros(c);
    if (Object.keys(c).length) return;
    const corpo = {
      titulo: form.titulo.trim(),
      texto: form.texto.trim(),
      animalId: form.animalId ? Number(form.animalId) : null,
    };
    setSalvando(true);
    try {
      const salva = form.id
        ? await api.editarPublicacao(form.id, corpo)
        : await api.criarPublicacao(corpo);
      const falhas = await aplicarFotos(
        fotos,
        (f) => api.fotoPublicacao(salva.id, f),
        (id) => api.removerFotoPublicacao(salva.id, id),
      );
      if (falhas)
        toast(
          `Publicação salva, mas ${falhas} foto(s) não foram enviadas. Abra a publicação e tente de novo.`,
          "erro",
        );
      else
        toast(
          form.id
            ? "Publicação atualizada."
            : "Publicação criada. Ela já aparece na página inicial.",
          "ok",
        );
      setForm(null);
      if (pagina === 0) lista.recarregar();
      else setPagina(0);
    } catch (e) {
      setErros({ ...errosDe(e), geral: msgDe(e) });
    } finally {
      setSalvando(false);
    }
  };

  const confirmarRemocao = async () => {
    if (!remover) return;
    setSalvando(true);
    try {
      await api.removerPublicacao(remover.id);
      toast("Publicação removida.", "ok");
      setRemover(null);
      lista.recarregar();
    } catch (e) {
      toast(msgDe(e), "erro");
      setRemover(null);
    } finally {
      setSalvando(false);
    }
  };

  const itens = lista.dados?.conteudo ?? [];

  return (
    <div className="pagina">
      <div className="cabeca">
        <div>
          <h1>Publicações da casa</h1>
          <p className="suave">
            Fotos, novidades e recados que aparecem para os visitantes na página
            inicial, da mais nova para a mais antiga.
          </p>
        </div>
        <Botao onClick={nova}>Nova publicação</Botao>
      </div>

      {lista.carregando ? (
        <CartoesSkeleton n={2} h={240} />
      ) : lista.erro ? (
        <ErroCarga erro={lista.erro} tentar={lista.recarregar} />
      ) : itens.length === 0 ? (
        <Vazio
          titulo="Nenhuma publicação ainda"
          texto="Conte uma novidade, mostre uma foto ou avise o que está acontecendo na casa."
        >
          <Botao onClick={nova}>Nova publicação</Botao>
        </Vazio>
      ) : (
        <>
          <div className="posts">
            {itens.map((p) => (
              <PostCard
                key={p.id}
                p={p}
                casa={casa.dados}
                acoes={
                  <>
                    <Botao variante="suave" pequeno onClick={() => editar(p)}>
                      Editar
                    </Botao>
                    <Botao
                      variante="perigo"
                      pequeno
                      onClick={() => setRemover(p)}
                    >
                      Remover
                    </Botao>
                  </>
                }
              />
            ))}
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

      <Janela
        larga
        aberta={!!form}
        titulo={form?.id ? "Editar publicação" : "Nova publicação"}
        onFechar={() => setForm(null)}
      >
        {form && (
          <form onSubmit={salvar} noValidate>
            <Campo
              label="Título"
              value={form.titulo}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
              erro={erros.titulo}
              maxLength={120}
            />
            <Area
              label="Texto"
              rows={5}
              value={form.texto}
              onChange={(e) => setForm({ ...form, texto: e.target.value })}
              erro={erros.texto}
              maxLength={2000}
            />
            <Seletor
              label="Sobre qual animal? (opcional)"
              value={form.animalId}
              onChange={(e) => setForm({ ...form, animalId: e.target.value })}
            >
              <option value="">Sobre a casa em geral</option>
              {animais.dados?.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome}
                </option>
              ))}
            </Seletor>
            <EditorFotos
              existentes={form.fotos}
              estado={fotos}
              onChange={setFotos}
              max={6}
            />
            {erros.geral && !erros.titulo && !erros.texto && (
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
                Publicar
              </Botao>
            </div>
          </form>
        )}
      </Janela>

      <Janela
        aberta={!!remover}
        titulo="Remover publicação?"
        onFechar={() => setRemover(null)}
      >
        <p>“{remover?.titulo}” e as fotos dela saem da página inicial.</p>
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
