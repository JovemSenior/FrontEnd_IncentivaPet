import { useEffect, useRef } from 'react'

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, o: Record<string, unknown>) => string
      remove: (id: string) => void
      reset: (id?: string) => void
    }
  }
}

export const CHAVE_TURNSTILE = (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined) ?? ''
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

function carregarScript(): Promise<void> {
  return new Promise((ok, falha) => {
    if (window.turnstile) return ok()
    let s = document.querySelector<HTMLScriptElement>('script[data-turnstile]')
    if (!s) {
      s = document.createElement('script')
      s.src = SCRIPT
      s.async = true
      s.dataset.turnstile = '1'
      document.head.appendChild(s)
    }
    s.addEventListener('load', () => ok())
    s.addEventListener('error', () => falha(new Error('captcha')))
  })
}

/** Captcha da Cloudflare. Só aparece se existir VITE_TURNSTILE_SITE_KEY e o servidor tiver o captcha ligado. */
export function Turnstile({ aoResolver, reiniciar }: { aoResolver: (token: string) => void; reiniciar?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const id = useRef<string>()
  const cb = useRef(aoResolver)
  cb.current = aoResolver

  useEffect(() => {
    if (!CHAVE_TURNSTILE) return
    let vivo = true
    carregarScript()
      .then(() => {
        if (!vivo || !ref.current || !window.turnstile) return
        id.current = window.turnstile.render(ref.current, {
          sitekey: CHAVE_TURNSTILE,
          language: 'pt-br',
          callback: (t: string) => cb.current(t),
          'expired-callback': () => cb.current(''),
          'error-callback': () => cb.current(''),
        })
      })
      .catch(() => cb.current(''))
    return () => {
      vivo = false
      if (id.current) window.turnstile?.remove(id.current)
    }
  }, [])

  useEffect(() => {
    if (reiniciar && id.current) {
      window.turnstile?.reset(id.current)
      cb.current('')
    }
  }, [reiniciar])

  if (!CHAVE_TURNSTILE) return null
  return <div ref={ref} className="turnstile" />
}
