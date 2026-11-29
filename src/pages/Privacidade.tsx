export default function Privacidade() {
  return (
    <div className="pagina texto-longo">
      <h1>Termo de privacidade</h1>
      <p className="suave">
        Em conformidade com a Lei Geral de Proteção de Dados (LGPD, Lei
        13.709/2018).
      </p>
      <div className="lgpd-lista">
        <section className="lgpd-caixa">
          <h2>Quais dados guardamos</h2>
          <p>
            Nome, email e telefone da conta, a foto de perfil (se você enviar),
            o histórico das suas doações, os comprovantes e as fotos dos itens
            que você enviar. Não pedimos endereço.
          </p>
        </section>
        <section className="lgpd-caixa">
          <h2>Sobre o seu CPF</h2>
          <p>
            Pedimos o CPF uma única vez, só para evitar contas repetidas e
            fraudes. O número não fica guardado: ele é transformado em um código
            irreversível (hash) e ninguém, nem a responsável, consegue ver o
            CPF.
          </p>
        </section>
        <section className="lgpd-caixa">
          <h2>Avisos por email</h2>
          <p>
            Os avisos sobre suas doações, como a confirmação e o agradecimento,
            são enviados para o email do seu cadastro.
          </p>
        </section>
        <section className="lgpd-caixa">
          <h2>Assistente virtual</h2>
          <p>
            As mensagens que você escreve no chat são enviadas a um serviço de
            inteligência artificial para gerar a resposta. Não escreva dados
            pessoais ali. As conversas não ficam salvas no Incentiva Pet.
          </p>
        </section>
        <section className="lgpd-caixa">
          <h2>Para que usamos</h2>
          <p>
            Só para criar sua conta, registrar suas doações e permitir que a
            responsável pela casa pet confirme o que recebeu. Não vendemos nem
            compartilhamos seus dados.
          </p>
        </section>
        <section className="lgpd-caixa">
          <h2>Quem vê seus comprovantes</h2>
          <p>
            Apenas você e a responsável pela casa pet. Eles e as fotos dos itens
            ficam em área privada, sem link público. A responsável sempre vê seu
            nome, sua foto e o histórico de doações. Seu email e seu telefone
            ela só vê se você permitir, em “Conta”, e você pode mudar isso
            quando quiser. Ela também pode bloquear contas em caso de fraude ou
            abuso.
          </p>
        </section>
        <section className="lgpd-caixa">
          <h2>Seus direitos</h2>
          <p>
            Você pode corrigir seus dados e excluir sua conta quando quiser, em
            “Conta”. Ao excluir, seus dados pessoais são anonimizados; as
            doações já confirmadas ficam no histórico da casa, sem identificar
            você.
          </p>
        </section>
      </div>
      <p className="suave">
        <em>
          Texto de apoio escrito para o projeto. O grupo deve revisar e ajustar
          com o professor antes da entrega final.
        </em>
      </p>
    </div>
  );
}
