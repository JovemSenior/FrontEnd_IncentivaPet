import { Link } from 'react-router-dom'
import { Vazio } from '../components/ui'

export default function Avisos({ tipo }: { tipo: '403' | '404' }) {
  return (
    <div className="pagina estreita">
      {tipo === '404' ? (
        <Vazio titulo="Essa página fugiu" texto="O endereço não existe ou mudou de lugar. Vamos voltar para um lugar seguro?">
          <Link to="/" className="btn btn-primario"><span>Ir para o início</span></Link>
        </Vazio>
      ) : (
        <Vazio titulo="Essa área é de outro perfil" texto="Sua conta não tem permissão para abrir esta tela.">
          <Link to="/" className="btn btn-primario"><span>Voltar ao início</span></Link>
        </Vazio>
      )}
    </div>
  )
}
