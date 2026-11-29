import type { Doacao, EstadoConservacao, Especie, ItemFalta, SexoAnimal, StatusDoacao, StatusItem } from '../types'

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const num = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 })

export const dinheiro = (v: number | null | undefined) => brl.format(v ?? 0)
export const qtd = (v: number, unidade: string) => (unidade === 'R$' ? brl.format(v) : `${num.format(v)} ${unidade}`)
export const data = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Sem data'

export const statusDoacao: Record<StatusDoacao, { rotulo: string; cor: 'amber' | 'green' | 'red' }> = {
  REGISTRADA: { rotulo: 'Aguardando conferência', cor: 'amber' },
  CONFIRMADA: { rotulo: 'Confirmada', cor: 'green' },
  NAO_RECEBIDA: { rotulo: 'Não recebida', cor: 'red' },
  RECUSADA: { rotulo: 'Recusada', cor: 'red' },
}
export const statusItem: Record<StatusItem, { rotulo: string; cor: 'amber' | 'green' | 'gray' | 'teal' }> = {
  ABERTO: { rotulo: 'Em falta', cor: 'amber' },
  PARCIAL: { rotulo: 'Parcial', cor: 'teal' },
  ATENDIDO: { rotulo: 'Atendido', cor: 'green' },
  ENCERRADO: { rotulo: 'Encerrado', cor: 'gray' },
}

/** Texto curto do que foi doado: "R$ 50,00" ou "3 kg de ração". */
export function resumoDoacao(d: Doacao): string {
  if (d.valor != null) return dinheiro(d.valor)
  return `${num.format(d.quantidade ?? 0)} ${d.unidade ?? ''}${d.descricaoItem ? ' · ' + d.descricaoItem : ''}`
}
export const progressoTexto = (i: ItemFalta) => `${qtd(i.recebido, i.unidade)} de ${qtd(i.meta, i.unidade)}`

export const mascaraTelefone = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

/** "12,50" ou "1.250,50" ou "12.5" -> número (NaN se inválido) */
export const paraNumero = (s: string) => {
  let t = s.trim()
  if (!t) return NaN
  t = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN
}

export const estadoConservacao: Record<EstadoConservacao, string> = { NOVO: 'Novo', BOM: 'Usado, em bom estado', USADO: 'Usado, com marcas de uso' }
export const especieNome: Record<Especie, string> = { GATO: 'Gato', CACHORRO: 'Cachorro', OUTRO: 'Outro animal' }
export const sexoNome: Record<SexoAnimal, string> = { MACHO: 'Macho', FEMEA: 'Fêmea', NAO_INFORMADO: 'Sexo não informado' }

/** Doação de dinheiro? Ela guarda valor e não guarda quantidade. */
export const ehDinheiro = (d: Doacao) => d.valor != null

/** Meta em dinheiro: "R$ 50,00 de R$ 100,00". */
export const progressoDinheiroTexto = (i: ItemFalta) => `${dinheiro(i.valorArrecadado)} de ${dinheiro(i.metaValor)}`

/** Quanto falta, em texto: "faltam 7 un". */
export const faltamTexto = (i: ItemFalta) => (i.faltam > 0 ? `faltam ${qtd(i.faltam, i.unidade)}` : 'meta atingida')

export const mascaraCpf = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 3) return d
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`
}
/** "2026-12-31" -> "31/12/2026" (sem passar por fuso). */
export const dataSimples = (iso: string | null) => {
  if (!iso) return ''
  const [a, m, d] = iso.slice(0, 10).split('-')
  return `${d}/${m}/${a}`
}
export const canalNome: Record<string, string> = { EMAIL: 'Email', TELEGRAM: 'Telegram', AMBOS: 'Email e Telegram' }
export const acaoHistorico: Record<string, string> = {
  CONTA_BLOQUEADA: 'Conta bloqueada',
  CONTA_DESBLOQUEADA: 'Conta desbloqueada',
  DOACAO_CONFIRMADA: 'Doação confirmada',
  DOACAO_NAO_RECEBIDA: 'Doação não recebida',
  DOACAO_RECUSADA: 'Produto recusado',
  DOACAO_EXTERNA: 'Doação registrada pela responsável',
}
