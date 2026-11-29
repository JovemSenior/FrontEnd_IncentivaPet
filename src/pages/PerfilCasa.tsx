import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useToast } from '../components/Toast'
import { Area, Botao, Campo, ErroCarga, Skeleton, errosDe, msgDe, useCarregar } from '../components/ui'
import { api, urlImagem } from '../lib/api'
import { mascaraTelefone } from '../lib/format'
import { telefoneValido, validarFoto } from '../lib/validators'

const UFS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO']
const inicial = { nome: '', descricao: '', cidade: '', estado: 'SP', bairro: '', exibirBairro: false, chavePix: '', telefoneContato: '', instagram: '', validadeMinimaDias: '30' }

export default function PerfilCasa() {
  const toast = useToast()
  const casa = useCarregar(() => api.casa(), [])
  const [f, setF] = useState(inicial)
  const [erros, setErros] = useState<Record<string, string>>({})
  const [salvando, setSalvando] = useState(false)
  const [foto, setFoto] = useState<string | null>(null)
  const [enviandoFoto, setEnviandoFoto] = useState(false)
  const [erroFoto, setErroFoto] = useState('')
  const entrada = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const c = casa.dados
    if (c) setFoto(c.fotoUrl)
    if (c) setF({ nome: c.nome, descricao: c.descricao, cidade: c.cidade, estado: c.estado, bairro: c.bairro ?? '', exibirBairro: c.exibirBairro, chavePix: c.chavePix, telefoneContato: mascaraTelefone(c.telefoneContato), instagram: c.instagram ?? '', validadeMinimaDias: String(c.validadeMinimaDias ?? 30) })
  }, [casa.dados])

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value })

  const escolherFoto = async (arq: File | null) => {
    if (!arq) return
    const m = validarFoto(arq)
    if (m) { setErroFoto(m); if (entrada.current) entrada.current.value = ''; return }
    setErroFoto(''); setEnviandoFoto(true)
    try { const c = await api.fotoCasa(arq); setFoto(c.fotoUrl); toast('Foto da casa atualizada.', 'ok') }
    catch (e) { setErroFoto(msgDe(e)) }
    finally { setEnviandoFoto(false); if (entrada.current) entrada.current.value = '' }
  }
  const tirarFoto = async () => {
    setEnviandoFoto(true); setErroFoto('')
    try { await api.removerFotoCasa(); setFoto(null); toast('Foto removida.', 'ok') }
    catch (e) { setErroFoto(msgDe(e)) }
    finally { setEnviandoFoto(false) }
  }

  const salvar = async (ev: FormEvent) => {
    ev.preventDefault()
    const c: Record<string, string> = {}
    if (!f.nome.trim()) c.nome = 'Informe o nome da casa.'
    if (!f.descricao.trim()) c.descricao = 'Escreva uma descrição.'
    if (!f.cidade.trim()) c.cidade = 'Informe a cidade.'
    if (!f.chavePix.trim()) c.chavePix = 'Informe a chave Pix.'
    if (!telefoneValido(f.telefoneContato)) c.telefoneContato = 'Informe o telefone com DDD.'
    const dias = Number(f.validadeMinimaDias)
    if (!/^\d{1,3}$/.test(f.validadeMinimaDias) || dias > 730) c.validadeMinimaDias = 'Informe um número de dias entre 0 e 730.'
    setErros(c)
    if (Object.keys(c).length) return
    setSalvando(true)
    try {
      await api.salvarCasa({
        nome: f.nome.trim(), descricao: f.descricao.trim(), cidade: f.cidade.trim(), estado: f.estado,
        bairro: f.bairro.trim() || null, exibirBairro: f.exibirBairro, chavePix: f.chavePix.trim(), telefoneContato: f.telefoneContato,
        instagram: f.instagram.trim() || null, validadeMinimaDias: dias,
      })
      toast('Perfil da casa atualizado.', 'ok')
    } catch (e) { setErros({ ...errosDe(e) }); toast(msgDe(e), 'erro') } finally { setSalvando(false) }
  }

  return (
    <div className="pagina estreita larga-md">
      <h1>Perfil da casa</h1>
      <p className="suave">Visitantes veem só nome, descrição, foto, cidade e estado. Pix, telefone e Instagram aparecem para quem estiver logado. Não existe campo de endereço, de propósito.</p>
      {casa.carregando ? <Skeleton h={480} /> : casa.erro ? <ErroCarga erro={casa.erro} tentar={casa.recarregar} /> : (
        <form className="painel-caixa" onSubmit={salvar} noValidate>
          <Campo label="Nome da casa" value={f.nome} onChange={set('nome')} erro={erros.nome} maxLength={120} />
          <Area label="Descrição" value={f.descricao} onChange={set('descricao')} erro={erros.descricao} maxLength={2000} />
          <div className="campo">
            <label htmlFor="foto-casa">Foto da casa</label>
            {foto && <img className="foto-casa-previa" src={urlImagem(foto)} alt="Foto atual da casa" />}
            <input id="foto-casa" ref={entrada} type="file" accept="image/jpeg,image/png,image/webp" disabled={enviandoFoto} onChange={(e) => escolherFoto(e.target.files?.[0] ?? null)} />
            <small>Clique e escolha uma foto do seu aparelho (JPG, PNG ou WEBP, até 5 MB). Ela é enviada na hora.</small>
            {foto && <div><Botao type="button" variante="perigo" pequeno carregando={enviandoFoto} onClick={tirarFoto}>Remover foto</Botao></div>}
            {erroFoto && <small className="erro" role="alert">{erroFoto}</small>}
          </div>
          <div className="duas">
            <Campo label="Cidade" value={f.cidade} onChange={set('cidade')} erro={erros.cidade} maxLength={80} />
            <div className="campo"><label htmlFor="uf">Estado</label><select id="uf" value={f.estado} onChange={set('estado')}>{UFS.map((u) => <option key={u}>{u}</option>)}</select></div>
          </div>
          <Campo label="Bairro (opcional)" value={f.bairro} onChange={set('bairro')} maxLength={80} />
          <label className="check"><input type="checkbox" checked={f.exibirBairro} onChange={(e) => setF({ ...f, exibirBairro: e.target.checked })} /><span>Mostrar o bairro para os usuários logados</span></label>
          <Campo label="Chave Pix" value={f.chavePix} onChange={set('chavePix')} erro={erros.chavePix} maxLength={140} dica="Recomendamos uma chave aleatória, e não o CPF." />
          <div className="duas">
            <Campo label="Telefone de contato" inputMode="tel" value={f.telefoneContato} onChange={(e) => setF({ ...f, telefoneContato: mascaraTelefone(e.target.value) })} erro={erros.telefoneContato} />
            <Campo label="Instagram (opcional)" placeholder="@casagatoamarelo" value={f.instagram} onChange={set('instagram')} erro={erros.instagram} maxLength={31} />
          </div>
          <Campo label="Prazo mínimo de validade (dias)" inputMode="numeric" maxLength={3} value={f.validadeMinimaDias} onChange={(e) => setF({ ...f, validadeMinimaDias: e.target.value.replace(/\D/g, '') })} erro={erros.validadeMinimaDias}
            dica="Para ração e medicamentos. Produtos que vencem antes disso só são aceitos se o doador confirmar. Use 0 para não exigir prazo." />
          <Botao type="submit" carregando={salvando}>Salvar perfil</Botao>
        </form>
      )}
    </div>
  )
}
