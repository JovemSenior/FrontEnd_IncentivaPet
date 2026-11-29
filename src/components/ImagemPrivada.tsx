import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useToast } from './Toast'
import { Janela, msgDe } from './ui'

/** Abre a foto do item doado (privada, exige login) num pop-up. Uso igual ao useComprovante. */
export function useFotoItem() {
  const toast = useToast()
  const [abrindo, setAbrindo] = useState<number | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])

  const abrir = async (id: number) => {
    setAbrindo(id)
    try { setUrl((await api.baixarFotoItem(id)).url) }
    catch (e) { toast(msgDe(e), 'erro') }
    finally { setAbrindo(null) }
  }
  const janela = (
    <Janela aberta={!!url} titulo="Foto do item" onFechar={() => setUrl(null)} larga>
      {url && <img className="comprovante-img" src={url} alt="Foto do item doado" />}
      <div className="linha-botoes">
        <button type="button" className="btn btn-suave" onClick={() => setUrl(null)}><span>Fechar</span></button>
      </div>
    </Janela>
  )
  return { abrir, abrindo, janela }
}
