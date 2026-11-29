import type { ItemFalta } from '../types'
import { dinheiro, faltamTexto, progressoDinheiroTexto, progressoTexto } from '../lib/format'
import { Barra } from './ui'

function Linha({ rotulo, pct, texto, extra }: { rotulo: string; pct: number; texto: string; extra?: string }) {
  return (
    <div className="prog-linha">
      <div className="prog-topo"><span>{rotulo}</span><b>{pct}%</b></div>
      <Barra pct={pct} />
      <small>{texto}{extra ? ` · ${extra}` : ''}</small>
    </div>
  )
}

/**
 * Dois acompanhamentos separados: unidades que chegaram e dinheiro arrecadado para o produto.
 * Só doações confirmadas pela responsável entram nestes números.
 */
export function ProgressoItem({ i }: { i: ItemFalta }) {
  if (i.unidade === 'R$') {
    return (
      <div className="prog">
        <Linha rotulo="Dinheiro arrecadado" pct={i.percentual} texto={`${dinheiro(i.recebido)} de ${dinheiro(i.meta)}`} extra={faltamTexto(i)} />
      </div>
    )
  }
  return (
    <div className="prog">
      <Linha rotulo="Unidades recebidas" pct={i.percentual} texto={progressoTexto(i)} extra={faltamTexto(i)} />
      {i.metaValor != null && (
        <Linha rotulo="Meta em dinheiro" pct={i.percentualValor} texto={progressoDinheiroTexto(i)}
          extra={i.faltamValor != null && i.faltamValor > 0 ? `faltam ${dinheiro(i.faltamValor)}` : 'meta atingida'} />
      )}
    </div>
  )
}
