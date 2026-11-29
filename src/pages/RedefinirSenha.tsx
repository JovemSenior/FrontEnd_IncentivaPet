import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useToast } from '../components/Toast'
import { Botao, CampoSenha, msgDe } from '../components/ui'
import { api } from '../lib/api'
import { senhaValida } from '../lib/validators'

export default function RedefinirSenha() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const nav = useNavigate()
  const toast = useToast()
  const [senha, setSenha] = useState('')
  const [conf, setConf] = useState('')
  const [erros, setErros] = useState<{ senha?: string; conf?: string }>({})
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  const enviar = async (ev: FormEvent) => {
    ev.preventDefault()
    const c: typeof erros = {}
    if (!senhaValida(senha)) c.senha = 'A senha não atende a todos os requisitos.'
    if (conf !== senha) c.conf = 'As senhas não são iguais.'
    setErros(c); setErro('')
    if (Object.keys(c).length) return
    setEnviando(true)
    try { await api.redefinirSenha(token, senha); toast('Senha alterada. Entre com a nova senha.', 'ok'); nav('/entrar', { replace: true }) }
    catch (e) { setErro(msgDe(e)) } finally { setEnviando(false) }
  }

  return (
    <div className="pagina estreita">
      <div className="painel-caixa">
        <h1>Nova senha</h1>
        {!token ? (
          <>
            <div className="alerta alerta-erro">Este link está incompleto. Peça uma nova recuperação de senha.</div>
            <Link to="/esqueci-senha" className="btn btn-primario largo"><span>Pedir novo link</span></Link>
          </>
        ) : (
          <form onSubmit={enviar} noValidate>
            <CampoSenha label="Nova senha" autoComplete="new-password" mostrarMedidor value={senha} onChange={(e) => setSenha(e.target.value)} erro={erros.senha} />
            <CampoSenha label="Confirmar nova senha" autoComplete="new-password" value={conf} onChange={(e) => setConf(e.target.value)} erro={erros.conf} />
            {erro && <div className="alerta alerta-erro" role="alert">{erro}<br /><Link to="/esqueci-senha" className="btn btn-fantasma btn-sm"><span>Pedir novo link</span></Link></div>}
            <Botao type="submit" carregando={enviando} className="largo">Salvar nova senha</Botao>
          </form>
        )}
      </div>
    </div>
  )
}
