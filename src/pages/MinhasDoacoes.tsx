import { useState } from 'react'
import { useComprovante } from '../components/Comprovante'
import { Link } from 'react-router-dom'
import { Aparecer, Botao, CartoesSkeleton, ErroCarga, Selo, Vazio, useCarregar } from '../components/ui'
import { api } from '../lib/api'
import { data, dataSimples, estadoConservacao, resumoDoacao, statusDoacao } from '../lib/format'

export default function MinhasDoacoes() {
  const [pagina, setPagina] = useState(0)
  const lista = useCarregar(() => api.minhasDoacoes(pagina), [pagina])
  const { abrir: ver, abrindo, janela: janelaComprovante } = useComprovante()

  return (
    <div className="pagina">
      <div className="cabeca">
        <div><h1>Minhas doações</h1><p className="suave">Acompanhe o que você registrou e o que já foi confirmado.</p></div>
        <Link to="/doar" className="btn btn-primario"><span>Nova doação</span></Link>
      </div>

      {lista.carregando ? <CartoesSkeleton n={3} h={96} /> : lista.erro ? <ErroCarga erro={lista.erro} tentar={lista.recarregar} /> : !lista.dados || lista.dados.conteudo.length === 0 ? (
        <Vazio titulo="Nenhuma doação ainda" texto="Quando você registrar sua primeira doação, ela aparece aqui com o status.">
          <Link to="/estante" className="btn btn-primario"><span>Ver a estante</span></Link>
        </Vazio>
      ) : (
        <>
          <ul className="lista-cartoes">
            {lista.dados.conteudo.map((d) => (
              <Aparecer key={d.id}>
                <li className="linha-doacao">
                  <div className="ld-principal">
                    <b>{resumoDoacao(d)}</b>
                    <small>{d.avulsa ? 'Produto avulso' : (d.itemTitulo ?? 'Doação livre')} · {d.categoria} · {data(d.dataDoacao)}{d.estadoConservacao ? ` · ${estadoConservacao[d.estadoConservacao]}` : ''}{d.validade ? ` · validade ${dataSimples(d.validade)}` : ''}</small>
                    {d.status === 'RECUSADA' && d.motivoRecusa && <small className="erro">Motivo da recusa: {d.motivoRecusa}</small>}
                  </div>
                  <Selo cor={statusDoacao[d.status].cor}>{statusDoacao[d.status].rotulo}</Selo>
                  {d.temComprovante && <Botao variante="fantasma" pequeno carregando={abrindo === d.id} onClick={() => ver(d.id)}>Ver comprovante</Botao>}
                </li>
              </Aparecer>
            ))}
          </ul>
          {lista.dados.totalPaginas > 1 && (
            <div className="paginacao">
              <Botao variante="suave" pequeno disabled={pagina === 0} onClick={() => setPagina(pagina - 1)}>Anterior</Botao>
              <span>Página {pagina + 1} de {lista.dados.totalPaginas}</span>
              <Botao variante="suave" pequeno disabled={pagina + 1 >= lista.dados.totalPaginas} onClick={() => setPagina(pagina + 1)}>Próxima</Botao>
            </div>
          )}
        </>
      )}
      {janelaComprovante}
    </div>
  )
}
