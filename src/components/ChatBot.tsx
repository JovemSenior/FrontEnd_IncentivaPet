import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "../lib/api";
import { useAuth } from "./Auth";
import type { MensagemChat } from "../types";
import { msgDe } from "./ui";

/** Nome da mascote do chat. Se quiser outro, troque aqui e em instrucoes.txt (back-end). */
export const NOME_MASCOTE = "Mel";
/** Foto opcional: coloque um arquivo em public/gato-chat.jpg. Sem ele, aparece o gatinho desenhado. */
const FOTO = "/gato-chat.jpg";

const boasVindas = (nome?: string) =>
  nome
    ? `Oi, ${nome}! Que bom ter você aqui. Eu sou a ${NOME_MASCOTE}, a gatinha assistente do Incentiva Pet, e estou aqui para tirar todas as suas dúvidas sobre a casa, os animais, como doar e o que está em falta.`
    : `Oi! Eu sou a ${NOME_MASCOTE}, a gatinha assistente do Incentiva Pet. Posso ajudar com dúvidas sobre a casa, os animais, como doar e o que está em falta.`;

/** Deixa links (https://...) clicáveis dentro do texto da resposta. */
function ComLinks({ texto }: { texto: string }) {
  const partes = texto.split(/(https?:\/\/[^\s<>"')]+)/g);
  return (
    <>
      {partes.map((p, i) => {
        if (!/^https?:\/\//.test(p)) return p;
        const url = p.replace(/[.,;:!?]+$/, "");
        const resto = p.slice(url.length);
        const rotulo = url
          .replace(/^https?:\/\/(www\.)?/, "")
          .replace(/\/$/, "");
        return (
          <span key={i}>
            <a href={url} target="_blank" rel="noreferrer noopener">
              {rotulo}
            </a>
            {resto}
          </span>
        );
      })}
    </>
  );
}
const SUGESTOES = ["Como eu doo?", "O que está em falta?", "Quem é a casa?"];

function GatoDesenho() {
  return (
    <svg className="chat-foto" viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" fill="#e6efed" />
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
    </svg>
  );
}

/** Foto da mascote; se o arquivo não existir, cai no desenho. */
function Foto({ tam }: { tam?: number }) {
  const [falhou, setFalhou] = useState(false);
  if (falhou) return <GatoDesenho />;
  return (
    <img
      className="chat-foto"
      src={FOTO}
      alt={`Foto da ${NOME_MASCOTE}`}
      width={tam}
      height={tam}
      onError={() => setFalhou(true)}
    />
  );
}

/** Bolinha no canto da tela que abre a conversa. Só aparece se o servidor avisar que o chat está ligado. */
export function ChatBot() {
  const [ativo, setAtivo] = useState(false);
  const [aberto, setAberto] = useState(false);
  const [dica, setDica] = useState(false);
  const [msgs, setMsgs] = useState<MensagemChat[]>([]);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const fim = useRef<HTMLDivElement>(null);
  const raiz = useRef<HTMLDivElement>(null);
  const { usuario } = useAuth();

  // quem entra ou sai da conta começa uma conversa nova (nada do chat anterior fica na tela)
  useEffect(() => {
    setMsgs([]);
    setTexto("");
    setErro("");
    setEnviando(false);
    setAberto(false);
  }, [usuario?.id]);

  useEffect(() => {
    api
      .config()
      .then((c) => setAtivo(c.chatAtivo))
      .catch(() => setAtivo(false));
  }, []);
  useEffect(() => {
    fim.current?.scrollIntoView({ block: "end" });
  }, [msgs, enviando, aberto]);
  useEffect(() => {
    if (!ativo) return;
    let jaViu = false;
    try {
      jaViu = sessionStorage.getItem("ip_chat_dica") === "1";
    } catch {
      /* ok */
    }
    if (jaViu) return;
    const t = window.setTimeout(() => setDica(true), 3500);
    return () => window.clearTimeout(t);
  }, [ativo]);

  // clicar (ou tocar) fora do chat, ou apertar Esc, fecha a conversa
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent | TouchEvent) => {
      if (raiz.current && !raiz.current.contains(e.target as Node))
        setAberto(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAberto(false);
    };
    document.addEventListener("mousedown", fora);
    document.addEventListener("touchstart", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("touchstart", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto]);

  if (!ativo) return null;

  const fecharDica = () => {
    setDica(false);
    try {
      sessionStorage.setItem("ip_chat_dica", "1");
    } catch {
      /* ok */
    }
  };
  const alternar = () => {
    fecharDica();
    setAberto(!aberto);
  };

  const mandar = async (conteudo: string) => {
    const t = conteudo.trim();
    if (!t || enviando) return;
    const novas: MensagemChat[] = [
      ...msgs,
      { papel: "user", texto: t.slice(0, 600) },
    ];
    setMsgs(novas);
    setTexto("");
    setErro("");
    setEnviando(true);
    try {
      // o servidor aceita até 600 caracteres por mensagem; respostas longas da Mel são cortadas só no histórico enviado
      const r = await api.chat(
        novas.slice(-8).map((m) => ({ ...m, texto: m.texto.slice(0, 600) })),
      );
      setMsgs([...novas, { papel: "assistant", texto: r.resposta }]);
    } catch (e) {
      setErro(msgDe(e));
    } finally {
      setEnviando(false);
    }
  };
  const enviar = (ev: FormEvent) => {
    ev.preventDefault();
    void mandar(texto);
  };

  return (
    <div className="chat" ref={raiz}>
      {aberto && (
        <section
          className="chat-janela"
          aria-label={`Conversa com a ${NOME_MASCOTE}`}
        >
          <header className="chat-topo">
            <span className="chat-avatar-topo">
              <Foto tam={44} />
            </span>
            <div>
              <b>{NOME_MASCOTE}</b>
              <small>Assistente do Incentiva Pet</small>
            </div>
            <button
              type="button"
              className="chat-fechar"
              onClick={() => setAberto(false)}
              aria-label="Fechar a conversa"
            >
              ×
            </button>
          </header>
          <div className="chat-msgs" aria-live="polite">
            <div className="chat-linha">
              <Foto tam={28} />
              <p className="chat-msg bot">
                {boasVindas(usuario?.nome?.trim().split(/\s+/)[0])}
              </p>
            </div>
            {msgs.length === 0 && (
              <div className="chat-sugestoes">
                {SUGESTOES.map((s) => (
                  <button key={s} type="button" onClick={() => void mandar(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
            {msgs.map((m, i) =>
              m.papel === "user" ? (
                <div key={i} className="chat-linha eu">
                  <p className="chat-msg eu">{m.texto}</p>
                </div>
              ) : (
                <div key={i} className="chat-linha">
                  <Foto tam={28} />
                  <p className="chat-msg bot">
                    <ComLinks texto={m.texto} />
                  </p>
                </div>
              ),
            )}
            {enviando && (
              <div className="chat-linha">
                <Foto tam={28} />
                <p
                  className="chat-msg bot chat-digitando"
                  aria-label="Escrevendo"
                >
                  <i />
                  <i />
                  <i />
                </p>
              </div>
            )}
            {erro && (
              <p className="chat-msg erro" role="alert">
                {erro}
              </p>
            )}
            <div ref={fim} />
          </div>
          <form onSubmit={enviar} className="chat-form">
            <input
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              maxLength={600}
              placeholder={`Pergunte para a ${NOME_MASCOTE}`}
              aria-label="Sua mensagem"
            />
            <button
              type="submit"
              className="chat-enviar"
              disabled={enviando || !texto.trim()}
              aria-label="Enviar"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden
              >
                <path d="M3 20.5v-6.8l9-1.7-9-1.7V3.5L22 12 3 20.5Z" />
              </svg>
            </button>
          </form>
        </section>
      )}
      {!aberto && dica && (
        <div className="chat-dica" role="status">
          Oi! Eu sou a {NOME_MASCOTE}. Posso te ajudar a doar?
          <button type="button" onClick={fecharDica} aria-label="Dispensar">
            ×
          </button>
        </div>
      )}
      <button
        type="button"
        className={`chat-bolha ${aberto ? "aberto" : ""}`}
        onClick={alternar}
        aria-expanded={aberto}
        aria-label={
          aberto ? "Fechar o chat" : `Conversar com a ${NOME_MASCOTE}`
        }
      >
        <Foto />
        <span className="chat-ponto" aria-hidden />
      </button>
    </div>
  );
}
