import { useState, type FormEvent } from 'react'
import { Gato } from '../components/Layout'
import { EditorFotos, aplicarFotos, fotosIntactas, type EstadoFotos } from '../components/Fotos'
import { useToast } from '../components/Toast'
import { Area, Botao, Campo, Cartao, CartoesSkeleton, ErroCarga, Janela, Selo, Seletor, Vazio, errosDe, msgDe, useCarregar } from '../components/ui'
import { api, urlImagem } from '../lib/api'
import { especieNome, sexoNome } from '../lib/format'
import type { Animal, Especie, SexoAnimal } from '../types'

interface Form {
  id?: number; nome: string; especie: Especie; sexo: SexoAnimal; idade: string
  castrado: boolean; vacinado: boolean; descricao: string; informacoes: string; fotos: Animal['fotos']
}
const vazio: Form = { nome: '', especie: 'GATO', sexo: 'NAO_INFORMADO', idade: '', castrado: false, vacinado: false, descricao: '', informacoes: '', fotos: [] }

export default function GerenciarAnimais() {
  const toast = useToast()
  const lista = useCarregar(() => api.animais(), [])
  const [form, setForm] = useState<Form | null>(null)
  const [fotos, setFotos] = useState<EstadoFotos>(fotosIntactas)
  const [erros, setErros] = useState<Record<string, string>>({})
  const [salvando, setSalvando] = useState(false)
  const [remover, setRemover] = useState<Animal | null>(null)

  const novo = () => { setErros({}); setFotos(fotosIntactas); setForm({ ...vazio }) }
  const editar = (a: Animal) => {
    setErros({}); setFotos(fotosIntactas)
    setForm({ id: a.id, nome: a.nome, especie: a.especie, sexo: a.sexo, idade: a.idade ?? '', castrado: a.castrado, vacinado: a.vacinado, descricao: a.descricao, informacoes: a.informacoes ?? '', fotos: a.fotos })
  }

  const salvar = async (ev: FormEvent) => {
    ev.preventDefault()
    if (!form) return
    const c: Record<string, string> = {}
    if (!form.nome.trim()) c.nome = 'Informe o nome do animal.'
    if (!form.descricao.trim()) c.descricao = 'Escreva uma descrição.'
    setErros(c)
    if (Object.keys(c).length) return
    const corpo = {
      nome: form.nome.trim(), especie: form.especie, sexo: form.sexo, idade: form.idade.trim() || null,
      castrado: form.castrado, vacinado: form.vacinado, descricao: form.descricao.trim(), informacoes: form.informacoes.trim() || null,
    }
    setSalvando(true)
    try {
      const salvo = form.id ? await api.editarAnimal(form.id, corpo) : await api.criarAnimal(corpo)
      const falhas = await aplicarFotos(fotos, (f) => api.fotoAnimal(salvo.id, f), (id) => api.removerFotoAnimal(salvo.id, id))
      if (falhas) toast(`${salvo.nome} foi salvo, mas ${falhas} foto(s) não foram enviadas. Abra o animal e tente de novo.`, 'erro')
      else toast(form.id ? 'Animal atualizado.' : 'Animal cadastrado.', 'ok')
      setForm(null); lista.recarregar()
    } catch (e) { setErros({ ...errosDe(e), geral: msgDe(e) }) } finally { setSalvando(false) }
  }

  const confirmarRemocao = async () => {
    if (!remover) return
    setSalvando(true)
    try { await api.removerAnimal(remover.id); toast('Animal removido.', 'ok'); setRemover(null); lista.recarregar() }
    catch (e) { toast(msgDe(e), 'erro'); setRemover(null) } finally { setSalvando(false) }
  }

  return (
    <div className="pagina">
      <div className="cabeca">
        <div><h1>Animais da casa</h1><p className="suave">Cadastre, edite e remova os bichinhos. Os visitantes veem esta lista na página inicial.</p></div>
        <Botao onClick={novo}>Novo animal</Botao>
      </div>

      {lista.carregando ? <CartoesSkeleton n={3} h={260} /> : lista.erro ? <ErroCarga erro={lista.erro} tentar={lista.recarregar} /> : (lista.dados ?? []).length === 0 ? (
        <Vazio titulo="Nenhum animal cadastrado" texto="Cadastre o primeiro bichinho da casa, com fotos e a história dele."><Botao onClick={novo}>Novo animal</Botao></Vazio>
      ) : (
        <div className="grade">
          {lista.dados!.map((a) => (
            <Cartao key={a.id} className="animal">
              <div className="animal-foto">
                {a.fotos[0] ? <img src={urlImagem(a.fotos[0].url)} alt={`Foto de ${a.nome}`} loading="lazy" /> : <Gato tam={72} />}
              </div>
              <div className="animal-corpo">
                <h3>{a.nome}</h3>
                <p className="suave pequeno">{especieNome[a.especie]} · {sexoNome[a.sexo]}{a.idade ? ` · ${a.idade}` : ''}</p>
                <div className="selos">
                  {a.castrado && <Selo cor="teal">Castrado</Selo>}
                  {a.vacinado && <Selo cor="green">Vacinado</Selo>}
                  <Selo cor="gray">{a.fotos.length} foto(s)</Selo>
                </div>
                <div className="linha-botoes">
                  <Botao variante="suave" pequeno onClick={() => editar(a)}>Editar</Botao>
                  <Botao variante="perigo" pequeno onClick={() => setRemover(a)}>Remover</Botao>
                </div>
              </div>
            </Cartao>
          ))}
        </div>
      )}

      <Janela larga aberta={!!form} titulo={form?.id ? 'Editar animal' : 'Novo animal'} onFechar={() => setForm(null)}>
        {form && (
          <form onSubmit={salvar} noValidate>
            <Campo label="Nome" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} erro={erros.nome} maxLength={80} />
            <div className="duas">
              <Seletor label="Espécie" value={form.especie} onChange={(e) => setForm({ ...form, especie: e.target.value as Especie })}>
                <option value="GATO">Gato</option><option value="CACHORRO">Cachorro</option><option value="OUTRO">Outro animal</option>
              </Seletor>
              <Seletor label="Sexo" value={form.sexo} onChange={(e) => setForm({ ...form, sexo: e.target.value as SexoAnimal })}>
                <option value="NAO_INFORMADO">Não informado</option><option value="MACHO">Macho</option><option value="FEMEA">Fêmea</option>
              </Seletor>
            </div>
            <Campo label="Idade (opcional)" placeholder="Ex.: 2 anos, filhote de 3 meses" value={form.idade} onChange={(e) => setForm({ ...form, idade: e.target.value })} maxLength={40} />
            <div className="checks">
              <label className="check"><input type="checkbox" checked={form.castrado} onChange={(e) => setForm({ ...form, castrado: e.target.checked })} /><span>Castrado</span></label>
              <label className="check"><input type="checkbox" checked={form.vacinado} onChange={(e) => setForm({ ...form, vacinado: e.target.checked })} /><span>Vacinado</span></label>
            </div>
            <Area label="Descrição" rows={4} value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} erro={erros.descricao} maxLength={2000}
              dica="A história e a personalidade do bichinho. É o texto que os visitantes leem." />
            <Area label="Informações (opcional)" rows={3} value={form.informacoes} onChange={(e) => setForm({ ...form, informacoes: e.target.value })} maxLength={2000}
              dica="Saúde, cuidados especiais, temperamento, se convive bem com outros animais." />
            <EditorFotos existentes={form.fotos} estado={fotos} onChange={setFotos} max={8} />
            {erros.geral && !erros.nome && !erros.descricao && <div className="alerta alerta-erro" role="alert">{erros.geral}</div>}
            <div className="linha-botoes">
              <Botao type="button" variante="suave" onClick={() => setForm(null)}>Cancelar</Botao>
              <Botao type="submit" carregando={salvando}>Salvar</Botao>
            </div>
          </form>
        )}
      </Janela>

      <Janela aberta={!!remover} titulo="Remover animal?" onFechar={() => setRemover(null)}>
        <p>{remover?.nome} e todas as fotos dele serão apagados. As publicações que citam esse animal continuam no ar, só sem o nome dele.</p>
        <div className="linha-botoes">
          <Botao variante="suave" onClick={() => setRemover(null)}>Cancelar</Botao>
          <Botao variante="perigo" carregando={salvando} onClick={confirmarRemocao}>Remover</Botao>
        </div>
      </Janela>
    </div>
  )
}
