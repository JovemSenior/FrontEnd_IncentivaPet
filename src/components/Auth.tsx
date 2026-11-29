import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { api, sessao } from '../lib/api'
import type { AuthResponse, Tipo, Usuario } from '../types'
import { useToast } from './Toast'

interface Ctx {
  usuario: Usuario | null
  carregando: boolean
  entrar: (r: AuthResponse) => void
  atualizar: (u: Usuario) => void
  sair: () => Promise<void>
}
const AuthCtx = createContext<Ctx>(null as unknown as Ctx)
export const useAuth = () => useContext(AuthCtx)

export function AuthProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [carregando, setCarregando] = useState(sessao.temToken())
  const timer = useRef<number>()

  const limparLocal = useCallback(() => {
    sessao.limpar()
    setUsuario(null)
    window.clearTimeout(timer.current)
  }, [])

  const agendarExpiracao = useCallback(() => {
    window.clearTimeout(timer.current)
    const ms = sessao.expiraEm() - Date.now()
    if (ms > 0) {
      timer.current = window.setTimeout(() => {
        limparLocal()
        toast('Sua sessão expirou. Entre novamente.', 'info')
      }, Math.min(ms, 2_000_000_000))
    }
  }, [limparLocal, toast])

  // se qualquer chamada voltar 401, derruba a sessão local
  useEffect(() => {
    sessao.aoReceber401(() => {
      limparLocal()
      toast('Sua sessão terminou. Entre novamente.', 'info')
    })
  }, [limparLocal, toast])

  // ao abrir a página com token guardado, confirma no servidor quem é a pessoa (o perfil vem sempre do servidor)
  useEffect(() => {
    if (!sessao.temToken()) return
    api.me()
      .then((u) => { setUsuario(u); agendarExpiracao() })
      .catch(() => limparLocal())
      .finally(() => setCarregando(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const entrar = (r: AuthResponse) => {
    sessao.salvar(r.token, r.expiraEmSegundos)
    setUsuario(r.usuario)
    agendarExpiracao()
  }
  const sair = async () => {
    try { await api.logout() } catch { /* mesmo se falhar, sai daqui */ }
    limparLocal()
  }
  return <AuthCtx.Provider value={{ usuario, carregando, entrar, atualizar: setUsuario, sair }}>{children}</AuthCtx.Provider>
}

/** Esconde telas por perfil. A checagem de verdade é do servidor; aqui é só para a interface. */
export function Protegida({ perfil, children }: { perfil?: Tipo; children: ReactNode }) {
  const { usuario, carregando } = useAuth()
  const loc = useLocation()
  if (carregando) return <div className="pagina"><div className="skeleton" style={{ height: 220 }} /></div>
  if (!usuario) return <Navigate to="/entrar" state={{ de: loc.pathname + loc.search }} replace />
  if (perfil && usuario.tipo !== perfil) return <Navigate to="/sem-permissao" replace />
  return <>{children}</>
}

export const casaDoPerfil = (t: Tipo) => (t === 'RESPONSAVEL' ? '/painel' : '/estante')
