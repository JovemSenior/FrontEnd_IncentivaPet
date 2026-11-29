import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useToast } from './Toast'
import { Botao } from './ui'

/** Pix copia e cola + QR code gerados pelo servidor com a chave da casa e o valor informado. */
export function PixPagamento({ valor }: { valor?: number }) {
  const toast = useToast()
  const [pix, setPix] = useState<{ copiaECola: string; chave: string } | null>(null)
  const [erro, setErro] = useState(false)

  useEffect(() => {
    let vivo = true
    const t = window.setTimeout(() => {
      api.pix(valor && valor > 0 ? valor : undefined)
        .then((p) => { if (vivo) { setPix(p); setErro(false) } })
        .catch(() => { if (vivo) setErro(true) })
    }, 400)
    return () => { vivo = false; window.clearTimeout(t) }
  }, [valor])

  const copiar = async (texto: string, msg: string) => {
    try { await navigator.clipboard.writeText(texto); toast(msg, 'ok') }
    catch { toast('Não foi possível copiar. Selecione o texto e copie.', 'erro') }
  }

  if (erro) return <div className="alerta alerta-erro">Não foi possível gerar o Pix agora. Use a chave da casa mostrada acima.</div>
  if (!pix) return <div className="skeleton" style={{ height: 120 }} aria-busy="true" />
  return (
    <div className="pix-box">
      <div className="pix-qr"><QRCodeSVG value={pix.copiaECola} size={168} level="M" marginSize={2} title="QR code do Pix" /></div>
      <div className="pix-texto">
        <b>Pague com o app do seu banco</b>
        <small>Abra o app, escolha Pix e leia o QR code, ou use o Pix copia e cola.{valor && valor > 0 ? ' O valor já vai preenchido.' : ' Digite o valor no app.'}</small>
        <code className="pix-codigo" aria-label="Pix copia e cola">{pix.copiaECola}</code>
        <div className="linha-botoes">
          <Botao variante="suave" pequeno type="button" onClick={() => copiar(pix.copiaECola, 'Pix copia e cola copiado!')}>Copiar Pix copia e cola</Botao>
          <Botao variante="fantasma" pequeno type="button" onClick={() => copiar(pix.chave, 'Chave Pix copiada!')}>Copiar só a chave</Botao>
        </div>
      </div>
    </div>
  )
}
