import { Suspense, useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { Avatar } from "./Avatar";
import { useAuth } from "./Auth";
import { ChatBot } from "./ChatBot";
import { useToast } from "./Toast";
import { Skeleton } from "./ui";

export const Gato = ({ tam = 34 }: { tam?: number }) => (
  <svg
    width={tam}
    height={tam}
    viewBox="0 0 64 64"
    aria-hidden
    className="gato"
  >
    <path
      d="M10 26 12 6l14 10c4-1 8-1 12 0L52 6l2 20c3 4 4 9 4 14 0 11-11 18-26 18S6 51 6 40c0-5 1-10 4-14Z"
      fill="#F5B731"
    />
    <path d="M13 12l1 11 8-6Zm38 0-1 11-8-6Z" fill="#FF9F68" />
    <ellipse cx="22" cy="35" rx="3.2" ry="4.2" fill="#12302E" />
    <ellipse cx="42" cy="35" rx="3.2" ry="4.2" fill="#12302E" />
    <circle cx="23" cy="33.5" r="1.1" fill="#fff" />
    <circle cx="43" cy="33.5" r="1.1" fill="#fff" />
    <path d="M29 42h6l-3 3.4Z" fill="#E4572E" />
    <path
      d="M32 45.4v2c-1.5 2-4 2-5 .6M32 47.4c1.5 2 4 2 5 .6"
      stroke="#12302E"
      strokeWidth="1.6"
      fill="none"
      strokeLinecap="round"
    />
  </svg>
);

const IconeSol = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    aria-hidden
  >
    <circle cx="12" cy="12" r="4.2" fill="currentColor" />
    <path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.9 1.9M16.8 16.8l1.9 1.9M5.3 18.7l1.9-1.9M16.8 7.2l1.9-1.9" />
  </svg>
);
const IconeLua = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden
  >
    <path d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a.7.7 0 0 0-.9-.9 9.6 9.6 0 1 0 12.9 12.9.7.7 0 0 0-.9-.9Z" />
  </svg>
);

export function Layout() {
  const { usuario, sair } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const toast = useToast();
  const [tema, setTema] = useState(
    document.documentElement.dataset.tema ?? "light",
  );

  useEffect(() => {
    scrollTo(0, 0);
  }, [loc.pathname]);

  const alternar = () => {
    const t = tema === "dark" ? "light" : "dark";
    document.documentElement.dataset.tema = t;
    try {
      localStorage.setItem("ip_tema", t);
    } catch {
      /* ok */
    }
    setTema(t);
  };
  const deslogar = async () => {
    await sair();
    toast("Você saiu da conta. Até logo!", "ok");
    nav("/");
  };

  const links: { a: string; t: string; curto?: string; fim?: boolean }[] =
    !usuario
      ? [{ a: "/", t: "Início", fim: true }]
      : usuario.tipo === "RESPONSAVEL"
        ? [
            { a: "/painel", t: "Painel", fim: true },
            { a: "/painel/animais", t: "Animais" },
            { a: "/painel/doadores", t: "Doadores" },
            { a: "/painel/publicacoes", t: "Publicações", curto: "Novidades" },
            { a: "/painel/estante", t: "Estante" },
            { a: "/painel/casa", t: "Casa" },
            { a: "/conta", t: "Conta" },
          ]
        : [
            { a: "/", t: "Início", fim: true },
            { a: "/estante", t: "Estante" },
            { a: "/doar", t: "Doar" },
            { a: "/casa", t: "A casa" },
            { a: "/minhas-doacoes", t: "Minhas doações", curto: "Histórico" },
            { a: "/conta", t: "Conta" },
          ];

  return (
    <>
      <a href="#conteudo" className="pular">
        Pular para o conteúdo
      </a>

      <header className="topo">
        <div className="topo-in">
          <Link
            to={usuario?.tipo === "RESPONSAVEL" ? "/painel" : "/"}
            className="marca"
            aria-label="Incentiva Pet, início"
          >
            <span>Incentiva Pet</span>
          </Link>
          <nav className="menu" aria-label="Principal">
            {links.map((l) => (
              <NavLink
                key={l.a}
                to={l.a}
                end={l.fim}
                className={({ isActive }) => (isActive ? "ativo" : "")}
              >
                {l.t}
              </NavLink>
            ))}
          </nav>
          <div className="topo-acoes">
            <button
              type="button"
              className="btn-tema"
              onClick={alternar}
              aria-label={
                tema === "dark"
                  ? "Mudar para o tema claro"
                  : "Mudar para o tema escuro"
              }
              title={tema === "dark" ? "Tema claro" : "Tema escuro"}
            >
              {tema === "dark" ? <IconeSol /> : <IconeLua />}
            </button>
            {usuario ? (
              <>
                <Link
                  to="/conta"
                  className="topo-avatar"
                  aria-label="Minha conta"
                >
                  <Avatar
                    nome={usuario.nome}
                    fotoUrl={usuario.fotoUrl}
                    tamanho={32}
                  />
                </Link>
                <button className="btn btn-suave btn-sm" onClick={deslogar}>
                  <span>Sair</span>
                </button>
              </>
            ) : (
              <>
                <Link to="/entrar" className="btn btn-fantasma btn-sm">
                  <span>Entrar</span>
                </Link>
                <Link to="/cadastro" className="btn btn-primario btn-sm">
                  <span>Cadastrar</span>
                </Link>
              </>
            )}
          </div>
        </div>
        {usuario &&
          usuario.tipo === "DOADOR" &&
          !usuario.emailVerificado &&
          loc.pathname !== "/conta" && (
            <div className="aviso-email">
              <span>Falta confirmar seu email para registrar doações.</span>{" "}
              <Link to="/conta#verificar" className="btn btn-primario btn-sm">
                <span>Confirmar agora</span>
              </Link>
            </div>
          )}
        {usuario &&
          usuario.tipo === "DOADOR" &&
          usuario.emailVerificado &&
          !usuario.cpfInformado &&
          loc.pathname !== "/conta" && (
            <div className="aviso-email">
              <span>Informe seu CPF para poder registrar doações.</span>{" "}
              <Link to="/conta#cpf" className="btn btn-primario btn-sm">
                <span>Informar CPF</span>
              </Link>
            </div>
          )}
      </header>

      <main id="conteudo" className={usuario ? "com-tabbar" : ""}>
        <Suspense
          fallback={
            <div className="pagina">
              <Skeleton h={260} />
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>

      {usuario && (
        <nav className="tabbar" aria-label="Navegação">
          {links.map((l) => (
            <NavLink
              key={l.a}
              to={l.a}
              end={l.fim}
              className={({ isActive }) => (isActive ? "ativo" : "")}
            >
              {l.curto ?? l.t}
            </NavLink>
          ))}
        </nav>
      )}

      <ChatBot />

      <footer className="rodape">
        <div className="rodape-in">
          <div className="rodape-marca">
            <b>Incentiva Pet</b>
            <p>
              Plataforma de doações que conecta quem quer ajudar a quem cuida
              dos animais. Em parceria com a casa pet Gato Amarelo.
            </p>
          </div>
          <nav className="rodape-col" aria-label="Rodapé: navegação">
            <h3>Navegação</h3>
            <Link to={usuario?.tipo === "RESPONSAVEL" ? "/painel" : "/"}>
              Início
            </Link>
            {usuario ? (
              usuario.tipo === "DOADOR" && (
                <>
                  <Link to="/estante">Estante</Link>
                  <Link to="/doar">Doar</Link>
                  <Link to="/casa">A casa</Link>
                  <Link to="/minhas-doacoes">Minhas doações</Link>
                </>
              )
            ) : (
              <>
                <Link to="/entrar">Entrar</Link>
                <Link to="/cadastro">Criar conta</Link>
              </>
            )}
          </nav>
          <nav className="rodape-col" aria-label="Rodapé: institucional">
            <h3>Institucional</h3>
            <Link to="/privacidade">Termo de privacidade (LGPD)</Link>
            {usuario && <Link to="/conta">Minha conta</Link>}
          </nav>
        </div>
        <div className="rodape-fim">
          <span>
            © {new Date().getFullYear()} Incentiva Pet. Todos os direitos
            reservados.
          </span>
          <span>Seus dados são protegidos conforme a LGPD.</span>
        </div>
      </footer>
    </>
  );
}
