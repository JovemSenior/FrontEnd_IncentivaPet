import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { casaDoPerfil, useAuth } from '../components/Auth'
import { useToast } from '../components/Toast'
import { Turnstile, CHAVE_TURNSTILE } from '../components/Turnstile'
import { Botao, Campo, CampoSenha, errosDe, msgDe } from '../components/ui'
import { api } from '../lib/api'
import { mascaraCpf, mascaraTelefone } from '../lib/format'
import { cpfValido, emailValido, senhaValida, telefoneValido } from '../lib/validators'

export default function Cadastro() {
  const { usuario, entrar } = useAuth()
  const nav = useNavigate()
  const toast = useToast()
  const [f, setF] = useState({ nome: '', email: '', telefone: '', cpf: '', senha: '', confirmar: '' })
  const [captcha, setCaptcha] = useState('')
  const [reiniciar, setReiniciar] = useState(0)
  const [termo, setTermo] = useState(false)
  const [erros, setErros] = useState<Record<string, string>>({})
  const [erroGeral, setErroGeral] = useState('')
  const [enviando, setEnviando] = useState(false)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: k === 'telefone' ? mascaraTelefone(e.target.value) : k === 'cpf' ? mascaraCpf(e.target.value) : e.target.value })

  if (usuario) return <Navigate to={casaDoPerfil(usuario.tipo)} replace />

  const pronto = (r: Awaited<ReturnType<typeof api.cadastro>>) => {
    entrar(r)
    toast('Conta criada! Falta só confirmar seu email.', 'ok')
    nav(r.usuario.emailVerificado ? '/estante' : '/conta#verificar', { replace: true })
  }

  const enviar = async (ev: FormEvent) => {
    ev.preventDefault()
    const c: Record<string, string> = {}
    if (f.nome.trim().length < 2) c.nome = 'Informe seu nome.'
    if (!emailValido(f.email)) c.email = 'Informe um email válido.'
    if (!telefoneValido(f.telefone)) c.telefone = 'Informe o telefone com DDD.'
    if (!cpfValido(f.cpf)) c.cpf = 'CPF inválido. Confira os números.'
    if (CHAVE_TURNSTILE && !captcha) c.captcha = 'Confirme que você não é um robô.'
    if (!senhaValida(f.senha)) c.senha = 'A senha não atende a todos os requisitos.'
    if (f.confirmar !== f.senha) c.confirmar = 'As senhas não são iguais.'
    if (!termo) c.termo = 'É preciso aceitar o termo de privacidade.'
    setErros(c); setErroGeral('')
    if (Object.keys(c).length) return
    setEnviando(true)
    try {
      pronto(await api.cadastro({ nome: f.nome.trim(), email: f.email.trim(), senha: f.senha, telefone: f.telefone, cpf: f.cpf, aceitouTermo: termo, turnstileToken: captcha || undefined }))
    } catch (e) {
      setErros(errosDe(e))
      setErroGeral(msgDe(e))
      setCaptcha(''); setReiniciar((n) => n + 1)
    } finally { setEnviando(false) }
  }

  return (
    <div className="pagina estreita">
      <div className="painel-caixa">
        <h1>Crie sua conta</h1>
        <p className="suave">Leva um minuto. Você será sempre cadastrado como doador(a).</p>
        <form onSubmit={enviar} noValidate>
          <Campo label="Nome" autoComplete="name" value={f.nome} onChange={set('nome')} erro={erros.nome} maxLength={120} />
          <Campo label="Email" type="email" autoComplete="email" value={f.email} onChange={set('email')} erro={erros.email} />
          <Campo label="Telefone (com DDD)" inputMode="tel" autoComplete="tel" value={f.telefone} onChange={set('telefone')} erro={erros.telefone} />
          <Campo label="CPF" inputMode="numeric" autoComplete="off" value={f.cpf} onChange={set('cpf')} erro={erros.cpf} placeholder="000.000.000-00"
            dica="Usado só para evitar contas repetidas. Fica guardado de forma criptografada e ninguém vê o número." />
          <CampoSenha label="Senha" autoComplete="new-password" mostrarMedidor value={f.senha} onChange={set('senha')} erro={erros.senha} />
          <CampoSenha label="Confirmar senha" autoComplete="new-password" value={f.confirmar} onChange={set('confirmar')} erro={erros.confirmar} />
          <div className={`campo ${erros.captcha ? 'tem-erro' : ''}`}>
            <Turnstile aoResolver={setCaptcha} reiniciar={reiniciar} />
            {erros.captcha && <small className="erro" role="alert">{erros.captcha}</small>}
          </div>
          <div className={`campo ${erros.termo ? 'tem-erro' : ''}`}>
            <label className="check">
              <input type="checkbox" checked={termo} onChange={(e) => setTermo(e.target.checked)} />
              <span>Li e aceito o termo de privacidade.</span>
            </label>
            <Link to="/privacidade" target="_blank" className="btn btn-fantasma btn-sm" style={{ marginTop: 8 }}><span>Ler o termo de privacidade</span></Link>
            {erros.termo && <small className="erro" role="alert">{erros.termo}</small>}
          </div>
          {erroGeral && <div className="alerta alerta-erro" role="alert">{erroGeral}</div>}
          <Botao type="submit" carregando={enviando} className="largo">Criar conta</Botao>
        </form>
        <p className="centro suave" style={{ marginTop: 22 }}>Já tem conta?</p>
        <Link to="/entrar" className="btn btn-suave largo"><span>Entrar</span></Link>
      </div>
    </div>
  )
}
