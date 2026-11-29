import { useEffect, useState } from 'react'
import { useToast } from './Toast'
import { Janela, msgDe } from './ui'
import { api } from '../lib/api'

/**
 * Abre o comprovante num pop-up (sem sair da página).
 * Uso: const { abrir, abrindo, janela } = useComprovante(); ... {janela} no fim do JSX.
 */
export function useComprovante() {
  const toast = useToast()
  const [abrindo, setAbrindo] = useState<number | null>(null)
  const [arq, setArq] = useState<{ url: string; tipo: string } | null>(null)

  useEffect(() => () => { if (arq) URL.revokeObjectURL(arq.url) }, [arq])

  const abrir = async (id: number) => {
    setAbrindo(id)
    try { setArq(await api.baixarComprovante(id)) }
    catch (e) { toast(msgDe(e), 'erro') }
    finally { setAbrindo(null) }
  }

  const janela = (
    <Janela aberta={!!arq} titulo="Comprovante" onFechar={() => setArq(null)} larga>
      {arq && (arq.tipo === 'application/pdf'
        ? <iframe className="comprovante-pdf" src={arq.url} title="Comprovante em PDF" />
        : <img className="comprovante-img" src={arq.url} alt="Comprovante da doação" />)}
      <div className="linha-botoes">
        <button type="button" className="btn btn-suave" onClick={() => setArq(null)}><span>Fechar</span></button>
      </div>
    </Janela>
  )
  return { abrir, abrindo, janela }
}
