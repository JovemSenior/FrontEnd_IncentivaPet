# Incentiva Pet — Front-end

React + TypeScript + Vite, ligado à API Spring Boot (pasta `incentiva-pet-backend`). Sem biblioteca de componentes: o visual é CSS próprio, plano e sem efeitos (sem gradientes, sombras ou animações).

## Como rodar tudo no seu computador

### 1) Banco (MySQL que você já tem)
Não precisa criar nada: o banco `incentivapet` é criado sozinho na primeira subida do back-end.

### 2) Back-end (IntelliJ)
1. Abra a pasta `incentiva-pet-backend` como projeto Maven (SDK Java 21).
2. Copie `.env.example` para `.env` (na raiz do back-end) e preencha:
   - `DB_PASSWORD` = senha do seu MySQL (e `DB_USER=root`, se for usar o root local; o padrão do projeto é `incentiva`)
   - `JWT_SECRET` = um texto aleatório longo (48+ caracteres)
   - `RESPONSAVEL_EMAIL` e `RESPONSAVEL_SENHA` = login da responsável (senha com 12+ caracteres, maiúscula, número e especial)
3. Rode `IncentivaPetApplication`. A API sobe em `http://localhost:8080`.

> Com `EMAIL_HABILITADO=false` (padrão) nenhum e-mail é enviado: o **código de 6 dígitos** de confirmação e o **link de recuperar senha** aparecem no **console do IntelliJ**, numa linha começando com `[E-MAIL DESLIGADO - SOMENTE DESENVOLVIMENTO]`.

### 3) Front-end (VS Code)
```bash
npm install
npm run dev
```
Abra **http://localhost:5173** (essa porta é a que o back-end libera no CORS).

O arquivo `.env` do front já vem com `VITE_API_URL=http://localhost:8080`. Se a API estiver em outro endereço, mude lá e reinicie o `npm run dev`.

## Novidades desta versão
- **Cadastro** com CPF (guardado só como hash no servidor) e captcha opcional (`VITE_TURNSTILE_SITE_KEY`).
- **Conta:** foto de perfil, CPF (contas antigas e do Google informam aqui), escolha de avisos por email, Telegram ou os dois, com passo a passo para conectar o Telegram.
- **Doar:** Pix copia e cola com QR code, foto obrigatória do item, validade (ração e medicamentos) com aviso de prazo curto.
- **Responsável:** botão Recusar (com motivo), foto do item, relatório mensal em PDF, tela Doadores (lista, ficha, bloquear e desbloquear) e prazo mínimo de validade no Perfil da casa.
- **Chatbot** no canto da tela (aparece sozinho quando `IA_CHAVE` está preenchida no back-end).

## Roteiro de teste
1. **Responsável:** entre com `RESPONSAVEL_EMAIL`/`RESPONSAVEL_SENHA` → *Casa* (preencha o perfil e a chave Pix) → *Estante* (crie produtos).
2. **Doador:** abra uma janela anônima → *Cadastrar* → pegue o código no console do IntelliJ → *Conta* → confirme o e-mail → *Estante* → *Quero ajudar*.
3. Volte à responsável → *Painel* → **Confirmar**. A barra da meta sobe.

## Perfis e telas
| Perfil | Telas |
|---|---|
| Visitante | Início (perfil público da casa, sem Pix e sem telefone), Entrar, Cadastrar, Esqueci/Redefinir senha, Privacidade |
| Doador | Estante, Doar, Minhas doações, Conta (dados, confirmar e-mail, trocar senha, excluir conta) |
| Responsável | Painel (totais, filtros, confirmar/não recebida, comprovante), Estante (criar/editar/encerrar/remover), Doação externa, Perfil da casa |

## Onde mexer
- `src/lib/api.ts`: **todas as chamadas à API** (rotas, token, tratamento de erros 401/403/404/429/rede).
- `src/styles.css`: cores no topo (`--marca` é o verde petróleo `#1F6F6B` do RNF07).
- `src/components/Layout.tsx`: o desenho do gatinho (`Gato`) é provisório; troque pela logo do Breno.

## Segurança no front
Token em memória + `sessionStorage` (some ao fechar a aba) e sessão expira em 60 min; nenhum `dangerouslySetInnerHTML` (todo texto vem como texto puro); comprovantes são baixados por rota autenticada e abertos como blob; validação no navegador **e** no servidor; perfil sempre vindo do servidor. As telas escondidas por perfil são só conforto: quem barra de verdade é o back-end.
