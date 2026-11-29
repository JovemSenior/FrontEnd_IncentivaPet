import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { casaDoPerfil, useAuth } from '../components/Auth'
import { useToast } from '../components/Toast'
import { Botao, Campo, CampoSenha, msgDe } from '../components/ui'
import { api, ApiError } from '../lib/api'
import { emailValido } from '../lib/validators'
import type { AuthResponse } from '../types'

export default function Entrar() {
  const { usuario, entrar } = useAuth()
  const nav = useNavigate()
  const loc = useLocation()
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [errosCampo, setErrosCampo] = useState<{ email?: string; senha?: string }>({})
  const de = (loc.state as { de?: string } | null)?.de

  if (usuario) return <Navigate to={de ?? casaDoPerfil(usuario.tipo)} replace />

  const sucesso = (r: AuthResponse) => {
    entrar(r)
    toast(`Bem vindo(a), ${r.usuario.nome.split(' ')[0]}!`, 'ok')
    nav(de ?? casaDoPerfil(r.usuario.tipo), { replace: true })
  }
  const enviar = async (ev: FormEvent) => {
    ev.preventDefault()
    const c: typeof errosCampo = {}
    if (!emailValido(email)) c.email = 'Informe um email válido.'
    if (!senha) c.senha = 'Informe a senha.'
    setErrosCampo(c); setErro('')
    if (Object.keys(c).length) return
    setEnviando(true)
    try { sucesso(await api.login({ email: email.trim(), senha })) }
    catch (e) {
      if (e instanceof ApiError && e.status === 401) setErro('Email ou senha inválidos.')
      else setErro(msgDe(e))
    } finally { setEnviando(false) }
  }

  return (
    <div className="pagina estreita">
      <div className="painel-caixa">
        <h1>Que bom ver você de novo</h1>
        <p className="suave">Entre para ver a estante e registrar doações.</p>
        <form onSubmit={enviar} noValidate>
          <Campo label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} erro={errosCampo.email} />
          <CampoSenha label="Senha" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} erro={errosCampo.senha} />
          {erro && <div className="alerta alerta-erro" role="alert">{erro}</div>}
          <Botao type="submit" carregando={enviando} className="largo">Entrar</Botao>
        </form>
        <div className="acoes-linha">
          <Link to="/esqueci-senha" className="btn btn-fantasma"><span>Esqueci minha senha</span></Link>
        </div>
        <p className="centro suave" style={{ marginTop: 22 }}>Ainda não tem conta?</p>
        <Link to="/cadastro" className="btn btn-suave largo"><span>Criar minha conta</span></Link>
      </div>
    </div>
  )
}
