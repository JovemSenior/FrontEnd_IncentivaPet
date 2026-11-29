import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useToast } from '../components/Toast'
import { Area, Botao, Campo, Seletor, Skeleton, errosDe, msgDe, useCarregar } from '../components/ui'
import { api } from '../lib/api'
import { paraNumero } from '../lib/format'
import { emailValido } from '../lib/validators'

export default function DoacaoExterna() {
  const toast = useToast()
  const nav = useNavigate()
  const base = useCarregar(async () => {
    const [categorias, itens] = await Promise.all([api.categorias(), api.itens()])
    return { categorias, itens: itens.filter((i) => i.podeAjudar) }
  }, [])
  const [itemId, setItemId] = useState('')
  const [catId, setCatId] = useState('')
  const [email, setEmail] = useState('')
  const [desc, setDesc] = useState('')
  const [valor, setValor] = useState('')
  const [quant, setQuant] = useState('')
  const [unid, setUnid] = useState('un')
  const [obs, setObs] = useState('')
  const [erros, setErros] = useState<Record<string, string>>({})
  const [enviando, setEnviando] = useState(false)

  const item = base.dados?.itens.find((i) => String(i.id) === itemId)
  const categoria = useMemo(() => base.dados?.categorias.find((c) => c.id === (item ? item.categoriaId : Number(catId))), [base.dados, item, catId])
  const dinheiro = categoria?.unidadePadrao === 'R$'

  if (base.carregando) return <div className="pagina estreita"><Skeleton h={400} /></div>

  const enviar = async (ev: FormEvent) => {
    ev.preventDefault()
    const c: Record<string, string> = {}
    if (!categoria) c.categoria = 'Escolha a categoria.'
    if (email.trim() && !emailValido(email)) c.doadorEmail = 'Email inválido.'
    const v = paraNumero(valor), q = paraNumero(quant)
    if (categoria && dinheiro && !(v > 0)) c.valor = 'Informe um valor maior que zero.'
    if (categoria && !dinheiro) { if (!desc.trim()) c.descricaoItem = 'Descreva o que foi recebido.'; if (!(q > 0)) c.quantidade = 'Informe a quantidade.' }
    setErros(c)
    if (Object.keys(c).length || !categoria) return
    const corpo: Record<string, unknown> = { categoriaId: categoria.id, itemFaltaId: item?.id ?? null, doadorEmail: email.trim() || null, observacao: obs.trim() || null }
    if (dinheiro) { corpo.valor = v; corpo.forma = 'PIX' }
    else { corpo.quantidade = q; corpo.unidade = item ? item.unidade : unid; corpo.descricaoItem = desc.trim(); corpo.forma = 'ENTREGA' }
    setEnviando(true)
    try { await api.doacaoExterna(corpo); toast('Doação registrada e já confirmada.', 'ok'); nav('/painel') }
    catch (e) { setErros({ ...errosDe(e), geral: msgDe(e) }) } finally { setEnviando(false) }
  }

  return (
    <div className="pagina estreita larga-md">
      <h1>Doação recebida fora do site</h1>
      <p className="suave">Para quando alguém ajudou por WhatsApp ou pessoalmente. Ela já entra como confirmada e soma na meta.</p>
      <form className="painel-caixa" onSubmit={enviar} noValidate>
        <Seletor label="Produto da estante (opcional)" value={itemId} onChange={(e) => setItemId(e.target.value)}>
          <option value="">Sem produto específico</option>{base.dados?.itens.map((i) => <option key={i.id} value={i.id}>{i.titulo}</option>)}
        </Seletor>
        {!item && <Seletor label="Categoria" value={catId} onChange={(e) => setCatId(e.target.value)} erro={erros.categoria}>
          <option value="">Escolha…</option>{base.dados?.categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </Seletor>}
        <Campo label="Email do doador (opcional)" type="email" value={email} onChange={(e) => setEmail(e.target.value)} erro={erros.doadorEmail} dica="Se a pessoa tem conta, a doação aparece no histórico dela. Sem email, fica registrada em seu nome." />
        {categoria && dinheiro && <Campo label="Valor (R$)" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} erro={erros.valor} />}
        {categoria && !dinheiro && (
          <>
            <Campo label="O que foi recebido?" value={desc} onChange={(e) => setDesc(e.target.value)} erro={erros.descricaoItem} />
            <div className="duas">
              <Campo label="Quantidade" inputMode="decimal" value={quant} onChange={(e) => setQuant(e.target.value)} erro={erros.quantidade} />
              {item ? <Campo label="Unidade" value={item.unidade} readOnly /> : <Seletor label="Unidade" value={unid} onChange={(e) => setUnid(e.target.value)}><option value="un">un</option><option value="kg">kg</option></Seletor>}
            </div>
          </>
        )}
        <Area label="Observação (opcional)" rows={3} value={obs} onChange={(e) => setObs(e.target.value)} maxLength={500} />
        {erros.geral && <div className="alerta alerta-erro" role="alert">{erros.geral}</div>}
        <Botao type="submit" carregando={enviando} disabled={!categoria} className="largo">Registrar</Botao>
      </form>
    </div>
  )
}
