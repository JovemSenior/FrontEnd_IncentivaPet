import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../components/Auth'
import { useToast } from '../components/Toast'
import { Area, Botao, Campo, Seletor, Skeleton, errosDe, msgDe, useCarregar } from '../components/ui'
import { api, ApiError } from '../lib/api'
import { dinheiro as moeda, estadoConservacao, paraNumero, qtd } from '../lib/format'
import { validarComprovante, validarFoto } from '../lib/validators'
import { PixPagamento } from '../components/PixPagamento'
import type { EstadoConservacao } from '../types'

type Modo = 'dinheiro' | 'produto' | 'avulsa'

const modos: { id: Modo; titulo: string; texto: string }[] = [
  { id: 'dinheiro', titulo: 'Dinheiro (Pix)', texto: 'Valor, finalidade e comprovante.' },
  { id: 'produto', titulo: 'Produto da estante', texto: 'Doe uma necessidade da casa, toda ou só uma parte.' },
  { id: 'avulsa', titulo: 'Algo que tenho em casa', texto: 'Ofereça um produto que você já tem.' },
]

export default function Doar() {
  const { usuario } = useAuth()
  const nav = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const base = useCarregar(async () => {
    const [categorias, itens, casa] = await Promise.all([api.categorias(), api.itens(), api.casa()])
    return { categorias, itens, casa }
  }, [])

  const [modo, setModo] = useState<Modo>(() => {
    const t = params.get('tipo')
    if (t === 'dinheiro' || t === 'produto' || t === 'avulsa') return t
    return params.get('item') ? 'produto' : 'dinheiro'
  })
  const [itemId, setItemId] = useState(params.get('item') ?? '')
  const [categoriaId, setCategoriaId] = useState('')
  const [valor, setValor] = useState('')
  const [quantidade, setQuantidade] = useState('')
  const [unidade, setUnidade] = useState('un')
  const [descricao, setDescricao] = useState('')
  const [estado, setEstado] = useState<EstadoConservacao | ''>('')
  const [forma, setForma] = useState('ENTREGA')
  const [obs, setObs] = useState('')
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [erros, setErros] = useState<Record<string, string>>({})
  const [erro, setErro] = useState<ApiError | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const [foto, setFoto] = useState<File | null>(null)
  const [validade, setValidade] = useState('')
  const [aceitaCurta, setAceitaCurta] = useState(false)
  const inputArq = useRef<HTMLInputElement>(null)
  const inputFoto = useRef<HTMLInputElement>(null)

  if (base.carregando) return <div className="pagina estreita"><Skeleton h={420} /></div>
  if (base.erro || !base.dados) return <div className="pagina estreita"><div className="alerta alerta-erro">{base.erro?.message}</div></div>
  const { categorias, itens, casa } = base.dados

  const catDinheiro = categorias.find((c) => c.unidadePadrao === 'R$')
  const catsProduto = categorias.filter((c) => c.unidadePadrao !== 'R$')
  const disponiveis = modo === 'dinheiro' ? itens.filter((i) => i.aceitaDinheiro) : modo === 'produto' ? itens.filter((i) => i.aceitaProduto) : []
  const item = disponiveis.find((i) => String(i.id) === itemId)
  const catAvulsa = catsProduto.find((c) => String(c.id) === categoriaId)
  const q = paraNumero(quantidade)
  const catDoProduto = modo === 'produto' ? categorias.find((c) => c.id === item?.categoriaId) : modo === 'avulsa' ? catAvulsa : undefined
  const pedeValidade = !!catDoProduto?.exigeValidade
  const valorDigitado = paraNumero(valor)

  const trocarModo = (m: Modo) => {
    setModo(m); setItemId(''); setErros({}); setErro(null); setArquivo(null); setFoto(null); setValidade(''); setAceitaCurta(false)
  }
  const copiar = async () => {
    try { await navigator.clipboard.writeText(casa.chavePix); setCopiado(true); setTimeout(() => setCopiado(false), 2200) }
    catch { toast('Não deu para copiar. Selecione a chave e copie manualmente.', 'erro') }
  }
  const escolherArquivo = (f: File | null) => {
    if (!f) { setArquivo(null); return }
    const m = validarComprovante(f)
    if (m) { setErros((e) => ({ ...e, arquivo: m })); setArquivo(null); if (inputArq.current) inputArq.current.value = ''; return }
    setErros((e) => { const { arquivo: _a, ...resto } = e; return resto })
    setArquivo(f)
  }

  const escolherFoto = (f: File | null) => {
    if (!f) { setFoto(null); return }
    const m = validarFoto(f)
    if (m) { setErros((e) => ({ ...e, foto: m })); setFoto(null); if (inputFoto.current) inputFoto.current.value = ''; return }
    setErros((e) => { const { foto: _f, ...resto } = e; return resto })
    setFoto(f)
  }

  const enviar = async (ev: FormEvent) => {
    ev.preventDefault()
    if (enviando) return
    const c: Record<string, string> = {}
    let dados: Record<string, unknown> = {}
    const observacao = obs.trim() || null

    if (modo === 'dinheiro') {
      const v = paraNumero(valor)
      if (!catDinheiro) c.categoria = 'A categoria Dinheiro não foi encontrada.'
      if (!(v > 0)) c.valor = 'Informe um valor maior que zero.'
      if (!arquivo) c.arquivo = 'O comprovante é obrigatório para doações em dinheiro.'
      dados = { categoriaId: catDinheiro?.id, itemFaltaId: item ? item.id : null, forma: 'PIX', valor: v, observacao }
    } else if (modo === 'produto') {
      if (!item) c.item = 'Escolha a necessidade que você vai ajudar.'
      if (!(q > 0)) c.quantidade = 'Informe uma quantidade maior que zero.'
      if (!foto) c.foto = 'Envie uma foto do item que você vai doar.'
      if (pedeValidade && !validade) c.validade = 'Informe a data de validade do produto.'
      dados = {
        categoriaId: item?.categoriaId, itemFaltaId: item?.id, forma, quantidade: q, unidade: item?.unidade,
        descricaoItem: item?.titulo, observacao,
        validade: validade || null, aceitaValidadeCurta: aceitaCurta,
      }
    } else {
      if (!catAvulsa) c.categoria = 'Escolha a categoria do produto.'
      if (!descricao.trim()) c.descricao = 'Diga qual é o produto.'
      if (!(q > 0)) c.quantidade = 'Informe uma quantidade maior que zero.'
      if (!estado) c.estado = 'Conte em que estado ele está.'
      if (!foto) c.foto = 'Envie uma foto do item que você vai doar.'
      if (pedeValidade && !validade) c.validade = 'Informe a data de validade do produto.'
      dados = {
        categoriaId: catAvulsa?.id, itemFaltaId: null, forma, quantidade: q, unidade, descricaoItem: descricao.trim(),
        estadoConservacao: estado || null, observacao,
        validade: validade || null, aceitaValidadeCurta: aceitaCurta,
      }
    }
    setErros(c); setErro(null)
    if (Object.keys(c).length) return

    setEnviando(true)
    try {
      await api.registrarDoacao(dados, modo === 'dinheiro' ? arquivo : null, modo === 'dinheiro' ? null : foto)
      toast('Doação registrada! A responsável vai conferir e confirmar.', 'ok')
      nav('/minhas-doacoes', { replace: true })
    } catch (e) {
      setErros(errosDe(e)); setErro(e as ApiError)
    } finally { setEnviando(false) }
  }

  const sobra = item && q > 0 ? Math.max(item.faltam - q, 0) : null

  return (
    <div className="pagina estreita larga-md">
      <h1>Registrar doação</h1>
      <p className="suave">Primeiro faça a doação (Pix no seu banco ou entrega direta). Depois conte aqui para a responsável conferir. Só o que ela confirma entra nas metas.</p>

      {usuario && usuario.emailVerificado && !usuario.cpfInformado && (
        <div className="alerta alerta-aviso" role="alert">Informe seu CPF para conseguir registrar.<br /><Link to="/conta#cpf" className="btn btn-primario btn-sm"><span>Informar CPF</span></Link></div>
      )}
      {usuario && !usuario.emailVerificado && (
        <div className="alerta alerta-aviso" role="alert">Confirme seu email para conseguir registrar.<br /><Link to="/conta#verificar" className="btn btn-primario btn-sm"><span>Confirmar agora</span></Link></div>
      )}

      <div className="modos" role="group" aria-label="Tipo de doação">
        {modos.map((m) => (
          <button key={m.id} type="button" className={`modo ${modo === m.id ? 'on' : ''}`} aria-pressed={modo === m.id} onClick={() => trocarModo(m.id)}>
            <b>{m.titulo}</b><small>{m.texto}</small>
          </button>
        ))}
      </div>

      <form className="painel-caixa" onSubmit={enviar} noValidate>
        {modo === 'dinheiro' && (
          <>
            <div className="pix-caixa">
              <div><small>Chave Pix da casa</small><code>{casa.chavePix}</code></div>
              <Botao type="button" variante="suave" pequeno onClick={copiar}>{copiado ? 'Copiado' : 'Copiar'}</Botao>
            </div>
            <p className="suave pequeno">O Pix é feito no aplicativo do seu banco, fora deste site. Depois volte aqui e anexe o comprovante.</p>
            <Campo label="Valor doado (R$)" inputMode="decimal" placeholder="50,00" value={valor} onChange={(e) => setValor(e.target.value)} erro={erros.valor} />
            <PixPagamento valor={valorDigitado > 0 ? valorDigitado : undefined} />
            <Seletor label="Finalidade" value={itemId} onChange={(e) => setItemId(e.target.value)} erro={erros.itemFaltaId}>
              <option value="">Onde a casa mais precisar</option>
              {disponiveis.map((i) => <option key={i.id} value={i.id}>{i.titulo}</option>)}
            </Seletor>
            {item && (
              <div className="alerta alerta-ok">
                Meta em dinheiro de <b>{item.titulo}</b>: {moeda(item.valorArrecadado)} de {moeda(item.metaValor)}.
                {item.faltamValor != null && item.faltamValor > 0 && <> Faltam {moeda(item.faltamValor)}.</>}
                {item.unidade !== 'R$' && <><br />O dinheiro conta na meta financeira. As unidades do produto são contadas à parte, quando chegarem na casa.</>}
              </div>
            )}
          </>
        )}

        {modo === 'produto' && (
          <>
            <Seletor label="Qual necessidade você vai ajudar?" value={itemId} onChange={(e) => setItemId(e.target.value)} erro={erros.item || erros.itemFaltaId}>
              <option value="">Escolha…</option>
              {disponiveis.map((i) => <option key={i.id} value={i.id}>{i.titulo} (faltam {qtd(i.faltam, i.unidade)})</option>)}
            </Seletor>
            {disponiveis.length === 0 && <p className="suave pequeno">Nenhuma necessidade aceita produtos agora. Você pode contribuir em dinheiro ou oferecer algo que tem em casa.</p>}
            {item && (
              <div className="alerta alerta-ok">
                Meta de <b>{item.titulo}</b>: {qtd(item.meta, item.unidade)}. Já chegaram {qtd(item.recebido, item.unidade)} e faltam {qtd(item.faltam, item.unidade)}.
                <br />Você pode doar menos que o total, qualquer quantidade ajuda.
              </div>
            )}
            {item && (
              <>
                <div className="duas">
                  <Campo label={`Quantidade (${item.unidade})`} inputMode="decimal" value={quantidade} onChange={(e) => setQuantidade(e.target.value)} erro={erros.quantidade}
                    dica={sobra != null ? (q > item.faltam ? `Isso passa do que falta (${qtd(item.faltam, item.unidade)}). Tudo bem, mas confira.` : `Depois de confirmada, vão faltar ${qtd(sobra, item.unidade)}.`) : undefined} />
                  <Seletor label="Como vai chegar à casa?" value={forma} onChange={(e) => setForma(e.target.value)} erro={erros.forma}>
                    <option value="ENTREGA">Entrega direta</option>
                    <option value="CORREIOS">Correios</option>
                  </Seletor>
                </div>
                <Botao type="button" variante="fantasma" pequeno onClick={() => setQuantidade(String(item.faltam).replace('.', ','))} disabled={item.faltam <= 0}>Doar tudo que falta</Botao>
              </>
            )}
          </>
        )}

        {modo === 'avulsa' && (
          <>
            <p className="suave pequeno">Tem algo parado em casa que a Gato Amarelo pode usar? Conte o que é e em que estado está. A responsável combina a entrega e confirma quando receber.</p>
            <Seletor label="Categoria" value={categoriaId} onChange={(e) => { setCategoriaId(e.target.value); const c = catsProduto.find((x) => String(x.id) === e.target.value); if (c) setUnidade(c.unidadePadrao) }} erro={erros.categoria || erros.categoriaId}>
              <option value="">Escolha…</option>
              {catsProduto.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </Seletor>
            <Campo label="Produto" placeholder="Ex.: caminha média, caixa de transporte" value={descricao} onChange={(e) => setDescricao(e.target.value)} erro={erros.descricaoItem || erros.descricao} maxLength={255} />
            <div className="duas">
              <Campo label="Quantidade" inputMode="decimal" value={quantidade} onChange={(e) => setQuantidade(e.target.value)} erro={erros.quantidade} />
              <Seletor label="Unidade" value={unidade} onChange={(e) => setUnidade(e.target.value)} erro={erros.unidade}>
                <option value="un">un (unidades)</option>
                <option value="kg">kg (quilos)</option>
              </Seletor>
            </div>
            <div className="duas">
              <Seletor label="Estado de conservação" value={estado} onChange={(e) => setEstado(e.target.value as EstadoConservacao | '')} erro={erros.estado || erros.estadoConservacao}>
                <option value="">Escolha…</option>
                {(Object.keys(estadoConservacao) as EstadoConservacao[]).map((k) => <option key={k} value={k}>{estadoConservacao[k]}</option>)}
              </Seletor>
              <Seletor label="Como vai chegar à casa?" value={forma} onChange={(e) => setForma(e.target.value)} erro={erros.forma}>
                <option value="ENTREGA">Entrega direta</option>
                <option value="CORREIOS">Correios</option>
              </Seletor>
            </div>
          </>
        )}

        {pedeValidade && (modo === 'produto' ? !!item : !!catAvulsa) && (
          <>
            <Campo label="Data de validade" type="date" value={validade} onChange={(e) => { setValidade(e.target.value); setAceitaCurta(false) }} erro={erros.validade}
              dica={`A casa pede produtos com pelo menos ${casa.validadeMinimaDias} dias de validade.`} />
            {erro?.codigo === 'VALIDADE_CURTA' && (
              <label className="check"><input type="checkbox" checked={aceitaCurta} onChange={(e) => setAceitaCurta(e.target.checked)} /><span>Entendi o aviso e quero doar mesmo assim.</span></label>
            )}
          </>
        )}

        {(modo === 'produto' && item) || (modo === 'avulsa' && catAvulsa) ? (
          <div className={`campo ${erros.foto ? 'tem-erro' : ''}`} key={'foto' + modo}>
            <label htmlFor="foto">Foto do item (obrigatória)</label>
            <input id="foto" ref={inputFoto} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => escolherFoto(e.target.files?.[0] ?? null)} />
            <small>JPG, PNG ou WEBP, até 5 MB.{foto ? ` Selecionada: ${foto.name}` : ''} A responsável usa a foto para conferir o item.</small>
            {erros.foto && <small className="erro" role="alert">{erros.foto}</small>}
          </div>
        ) : null}

        {(modo === 'dinheiro' || (modo === 'produto' && item) || (modo === 'avulsa' && catAvulsa)) && (
          <>
            {modo === 'dinheiro' && (
              <div className={`campo ${erros.arquivo ? 'tem-erro' : ''}`} key={modo}>
                <label htmlFor="comp">Comprovante do Pix (obrigatório)</label>
                <input id="comp" ref={inputArq} type="file" accept="image/jpeg,image/png,application/pdf" onChange={(e) => escolherArquivo(e.target.files?.[0] ?? null)} />
                <small>JPG, PNG ou PDF, até 5 MB.{arquivo ? ` Selecionado: ${arquivo.name}` : ''}</small>
                {erros.arquivo && <small className="erro" role="alert">{erros.arquivo}</small>}
              </div>
            )}
            <Area label={modo === 'avulsa' ? 'Observações sobre o estado (opcional)' : 'Observação (opcional)'} value={obs} onChange={(e) => setObs(e.target.value)} maxLength={500} rows={3}
              placeholder={modo === 'avulsa' ? 'Ex.: pouco usada, lavada, falta um brinquedo' : undefined} />
          </>
        )}

        {erro && <div className="alerta alerta-erro" role="alert">{msgDe(erro)}{erro.codigo === 'EMAIL_NAO_VERIFICADO' && <><br /><Link to="/conta#verificar" className="btn btn-primario btn-sm"><span>Confirmar email</span></Link></>}
          {erro.codigo === 'CPF_OBRIGATORIO' && <><br /><Link to="/conta#cpf" className="btn btn-primario btn-sm"><span>Informar CPF</span></Link></>}
          {erro.codigo === 'DOACAO_DUPLICADA' && <><br /><Link to="/minhas-doacoes" className="btn btn-suave btn-sm"><span>Ver minhas doações</span></Link></>}</div>}
        <Botao type="submit" carregando={enviando} className="largo" disabled={modo === 'produto' && !item}>Registrar doação</Botao>
      </form>
    </div>
  )
}
