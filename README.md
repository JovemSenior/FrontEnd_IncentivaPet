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

Copie `.env.example` para `.env` na raiz do front-end. Para usar a API local iniciada no passo anterior, configure `VITE_API_URL=http://localhost:8080` nesse arquivo. O exemplo aponta para a API no Render.

```bash
npm ci
npm run dev
```
Abra **http://localhost:5173** (essa porta é a que o back-end libera no CORS).

## Deploy no Vercel

Importe o repositório do front-end em **Add New → Project**. Selecione a pasta que contém `package.json`, `package-lock.json` e `vercel.json` como **Root Directory**.

| Campo no Vercel | Valor |
|---|---|
| Framework Preset | `Vite` |
| Root Directory | `.` |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Node.js Version | `24.x` |
| Production Branch | `main` |

O `vercel.json` define o framework, os comandos e o diretório de saída. Ele também encaminha as rotas internas ao `index.html`, de onde o React Router carrega a página solicitada. A versão do Node.js fica em **Settings → Build and Deployment**. [Vite no Vercel](https://vercel.com/docs/frameworks/frontend/vite) · [Versões do Node.js no Vercel](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)

Em **Environment Variables**, cadastre `VITE_API_URL` como **Config**, com o valor `https://backendpet-kz3z.onrender.com` para **Production**. Aplique também a **Preview** se esses deploys devem consumir a API do Render. Se o captcha estiver habilitado no serviço, cadastre a chave pública `VITE_TURNSTILE_SITE_KEY` nos ambientes correspondentes. [Variáveis no Vercel](https://vercel.com/docs/environment-variables)

As variáveis `VITE_*` entram no código entregue ao navegador. Mantenha as credenciais no back-end. Alterações nessas variáveis exigem um novo build. [Variáveis no Vite](https://vite.dev/guide/env-and-mode)

Clique em **Deploy**. Quando o build terminar, copie a origem HTTPS do front-end para configurá-la no Render.

### CORS no Render

1. No painel do Render, abra o serviço do back-end em **Environment** e edite `CORS_ORIGENS`.
2. Acrescente à lista a origem HTTPS do front-end, conforme exibido em **Settings → Domains** no Vercel. Separe as origens por vírgula e use apenas esquema, domínio e porta quando houver, sem caminho ou barra final. Preserve as origens existentes que ainda estiverem em uso. O exemplo inclui o desenvolvimento local e um domínio de produção fictício.

   ```text
   http://localhost:5173,https://seu-projeto.vercel.app
   ```

3. Se usar um domínio personalizado ou um deploy de **Preview**, inclua a origem exata de cada endereço que for acessar a API.
4. Use **Save and deploy** para aplicar a variável ao serviço existente. Depois do deploy do front-end, abra a página inicial e confirme nas ferramentas de rede do navegador que `/api/publico/config` responde com `Access-Control-Allow-Origin` igual à origem do site. Recarregue `/entrar` para conferir o acesso direto a uma rota interna. [Variáveis no Render](https://render.com/docs/configure-environment-variables)

### Validação local do build

```bash
npm ci
npx tsc --noEmit
npm run build
npm run preview
```

No endereço exibido pelo preview, abra a página inicial e recarregue uma rota como `/entrar` ou `/privacidade`. Para consumir a API do Render a partir do preview local, inclua também a origem exibida pelo Vite em `CORS_ORIGENS`, por exemplo `http://localhost:4173`.

## Novidades desta versão
- **Cadastro** com CPF (guardado só como hash no servidor) e captcha opcional (`VITE_TURNSTILE_SITE_KEY`).
- **Conta:** foto de perfil, CPF (contas antigas e do Google informam aqui), escolha de avisos por email, Telegram ou os dois, com passo a passo para conectar o Telegram.
- **Doar:** Pix copia e cola com QR code, foto obrigatória do item, validade (ração e medicamentos) com aviso de prazo curto.
- **Responsável:** botão Recusar (com motivo), foto do item, relatório mensal em PDF, tela Doadores (lista, ficha, bloquear e desbloquear) e prazo mínimo de validade no Perfil da casa.
- **Chatbot** no canto da tela (aparece sozinho quando `IA_CHAVE` está preenchida no back-end).

## Roteiro de teste local

Execute este roteiro com a API local em `VITE_API_URL=http://localhost:8080`.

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
