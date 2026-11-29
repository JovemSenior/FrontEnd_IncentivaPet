import { Link } from "react-router-dom";
import { ErroCarga, Skeleton, useCarregar } from "../components/ui";
import { api, urlImagem } from "../lib/api";
import { Gato } from "../components/Layout";

function IconeWhatsApp() {
  return (
    <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden>
      <circle cx="24" cy="24" r="24" fill="#25D366" />
      <path
        d="M24 10.5a13.5 13.5 0 0 0-11.7 20.2L10.5 37.5l7-1.8A13.5 13.5 0 1 0 24 10.5Z"
        fill="none"
        stroke="#fff"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M19 17.5c-.6 0-1.5.7-1.7 1.8-.4 2.7 1.8 6 4.2 8.2 2.1 1.9 4.9 3.2 6.9 2.5 1-.4 1.7-1.3 1.6-2l-2.8-1.6-1.5 1.1c-1.4-.5-3.1-2-3.8-3.5l1.1-1.4-1.2-3Z"
        fill="#fff"
      />
    </svg>
  );
}

function IconeInstagram() {
  return (
    <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden>
      <defs>
        <linearGradient id="grad-insta" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#FEDA75" />
          <stop offset="0.35" stopColor="#FA7E1E" />
          <stop offset="0.6" stopColor="#D62976" />
          <stop offset="0.85" stopColor="#962FBF" />
          <stop offset="1" stopColor="#4F5BD5" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="24" fill="url(#grad-insta)" />
      <rect
        x="12.5"
        y="12.5"
        width="23"
        height="23"
        rx="6.5"
        fill="none"
        stroke="#fff"
        strokeWidth="2.6"
      />
      <circle
        cx="24"
        cy="24"
        r="5.4"
        fill="none"
        stroke="#fff"
        strokeWidth="2.6"
      />
      <circle cx="30.6" cy="17.4" r="1.7" fill="#fff" />
    </svg>
  );
}

const soDigitos = (s: string) => s.replace(/\D/g, "");

/** Perfil da casa em modo leitura, para quem está logado como doador(a): sobre, contatos e como ajudar. */
export default function CasaPerfil() {
  const casa = useCarregar(() => api.casa(), []);

  if (casa.carregando)
    return (
      <div className="pagina estreita larga-md">
        <Skeleton h={320} />
      </div>
    );
  if (casa.erro || !casa.dados)
    return (
      <div className="pagina estreita larga-md">
        {casa.erro && <ErroCarga erro={casa.erro} tentar={casa.recarregar} />}
      </div>
    );
  const c = casa.dados;

  const tel = soDigitos(c.telefoneContato ?? "");
  const whats = tel
    ? `https://wa.me/${tel.length <= 11 ? "55" + tel : tel}`
    : null;
  const insta = (c.instagram ?? "")
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/\/$/, "");
  const local = [c.exibirBairro ? c.bairro : null, c.cidade, c.estado]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="pagina estreita larga-md">
      <div className="casa-topo">
        {c.fotoUrl ? (
          <img
            className="casa-foto"
            src={urlImagem(c.fotoUrl)}
            alt={`Foto da casa ${c.nome}`}
          />
        ) : (
          <div className="casa-foto casa-foto-vazia">
            <Gato tam={72} />
          </div>
        )}
        <div>
          <h1 style={{ margin: 0 }}>{c.nome}</h1>
          {local && (
            <p className="suave" style={{ margin: "4px 0 0" }}>
              {local}
            </p>
          )}
        </div>
      </div>

      <div className="painel-caixa">
        <h2>Sobre a casa</h2>
        <p style={{ whiteSpace: "pre-line" }}>{c.descricao}</p>
      </div>

      <div className="painel-caixa">
        <h2>Contatos</h2>
        {!whats && !insta ? (
          <p className="suave">A casa ainda não cadastrou contatos.</p>
        ) : (
          <div className="casa-redes">
            <div className="casa-redes-icones">
              {whats && (
                <a
                  className="rede-icone"
                  href={whats}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label="Chamar a casa no WhatsApp"
                  title="WhatsApp"
                >
                  <IconeWhatsApp />
                </a>
              )}
              {insta && (
                <a
                  className="rede-icone"
                  href={`https://instagram.com/${insta}`}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label="Abrir o Instagram da casa"
                  title="Instagram"
                >
                  <IconeInstagram />
                </a>
              )}
            </div>
            <p className="suave casa-redes-dica">
              ← Clique em um ícone para falar com a casa.
            </p>
          </div>
        )}
      </div>

      <div className="painel-caixa">
        <h2>Quer ajudar?</h2>
        <p className="suave">
          Veja o que a casa precisa agora ou faça uma doação por Pix.
        </p>
        <div className="linha-botoes">
          <Link to="/estante" className="btn btn-suave">
            <span>Ver a estante</span>
          </Link>
          <Link to="/doar" className="btn btn-primario">
            <span>Doar agora</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
