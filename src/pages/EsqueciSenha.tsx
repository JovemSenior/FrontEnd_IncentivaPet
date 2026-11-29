import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Botao, Campo } from '../components/ui'
import { api, ApiError } from '../lib/api'
import { emailValido } from '../lib/validators'

export default function EsqueciSenha() {
  const [email, setEmail] = useState('')
  const [erro, setErro] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [enviando, setEnviando] = useState(false)

  const enviar = async (ev: FormEvent) => {
    ev.preventDefault()
    if (!emailValido(email)) { setErro('Informe um email válido.'); return }
    setErro(''); setEnviando(true)
    try { await api.esqueciSenha(email.trim()); setEnviado(true) }
    catch (e) {
      // a resposta é sempre a mesma, exista a conta ou não; só avisamos de falha de rede ou excesso de pedidos
      if (e instanceof ApiError && (e.status === 0 || e.status === 429)) setErro(e.message)
      else setEnviado(true)
    } finally { setEnviando(false) }
  }

  return (
    <div className="pagina estreita">
      <div className="painel-caixa">
        <h1>Recuperar senha</h1>
        {enviado ? (
          <>
            <div className="alerta alerta-ok" role="status">Se o email estiver cadastrado, enviamos as instruções para recuperar a senha. O link vale por 30 minutos.</div>
            <Link to="/entrar" className="btn btn-primario largo"><span>Voltar para o login</span></Link>
          </>
        ) : (
          <form onSubmit={enviar} noValidate>
            <p className="suave">Informe o email da sua conta e enviaremos um link para criar uma nova senha.</p>
            <Campo label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} erro={erro} />
            <Botao type="submit" carregando={enviando} className="largo">Enviar link</Botao>
            <div className="acoes-linha"><Link to="/entrar" className="btn btn-fantasma"><span>Voltar</span></Link></div>
          </form>
        )}
      </div>
    </div>
  )
}
