import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { ApiError } from "../lib/api";
import { forcaSenha, regrasSenha } from "../lib/validators";

/* ---------- carregar dados da API ---------- */
export function useCarregar<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [dados, setDados] = useState<T | null>(null);
  const [erro, setErro] = useState<ApiError | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [n, setN] = useState(0);
  useEffect(() => {
    let vivo = true;
    setCarregando(true);
    fn()
      .then((d) => {
        if (vivo) {
          setDados(d);
          setErro(null);
        }
      })
      .catch((e) => {
        if (vivo)
          setErro(
            e instanceof ApiError
              ? e
              : new ApiError(0, "ERRO", "Algo deu errado."),
          );
      })
      .finally(() => {
        if (vivo) setCarregando(false);
      });
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n]);
  const recarregar = useCallback(() => setN((x) => x + 1), []);
  return { dados, setDados, erro, carregando, recarregar };
}

/* ---------- botão ---------- */
interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: "primario" | "suave" | "perigo" | "fantasma";
  carregando?: boolean;
  pequeno?: boolean;
}
export function Botao({
  variante = "primario",
  carregando,
  pequeno,
  children,
  disabled,
  className = "",
  ...r
}: BtnProps) {
  return (
    <button
      {...r}
      disabled={disabled || carregando}
      aria-busy={carregando}
      className={`btn btn-${variante} ${pequeno ? "btn-sm" : ""} ${className}`}
    >
      <span>{children}</span>
    </button>
  );
}

/* ---------- campos ---------- */
interface CampoBase {
  label: string;
  erro?: string;
  dica?: string;
}
export function Campo({
  label,
  erro,
  dica,
  ...r
}: CampoBase & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className={`campo ${erro ? "tem-erro" : ""}`}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        aria-invalid={!!erro}
        aria-describedby={erro ? id + "e" : dica ? id + "d" : undefined}
        {...r}
      />
      {dica && !erro && <small id={id + "d"}>{dica}</small>}
      {erro && (
        <small id={id + "e"} className="erro" role="alert">
          {erro}
        </small>
      )}
    </div>
  );
}
export function Area({
  label,
  erro,
  dica,
  ...r
}: CampoBase & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <div className={`campo ${erro ? "tem-erro" : ""}`}>
      <label htmlFor={id}>{label}</label>
      <textarea id={id} rows={4} aria-invalid={!!erro} {...r} />
      {dica && !erro && <small>{dica}</small>}
      {erro && (
        <small className="erro" role="alert">
          {erro}
        </small>
      )}
    </div>
  );
}
export function Seletor({
  label,
  erro,
  dica,
  children,
  ...r
}: CampoBase & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <div className={`campo ${erro ? "tem-erro" : ""}`}>
      <label htmlFor={id}>{label}</label>
      <select id={id} aria-invalid={!!erro} {...r}>
        {children}
      </select>
      {dica && !erro && <small>{dica}</small>}
      {erro && (
        <small className="erro" role="alert">
          {erro}
        </small>
      )}
    </div>
  );
}
/** Olho aberto = senha visível; olho fechado (riscado) = senha escondida. */
function IconeOlho({ aberto }: { aberto: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {!aberto && <path d="M4 4l16 16" />}
    </svg>
  );
}

export function CampoSenha({
  label,
  erro,
  mostrarMedidor,
  ...r
}: CampoBase & {
  mostrarMedidor?: boolean;
} & InputHTMLAttributes<HTMLInputElement>) {
  const [ver, setVer] = useState(false);
  const id = useId();
  const valor = String(r.value ?? "");
  const f = forcaSenha(valor);
  return (
    <div className={`campo ${erro ? "tem-erro" : ""}`}>
      <label htmlFor={id}>{label}</label>
      <div className="senha-wrap">
        <input
          id={id}
          type={ver ? "text" : "password"}
          aria-invalid={!!erro}
          maxLength={72}
          {...r}
        />
        <button
          type="button"
          className="olho"
          onClick={() => setVer(!ver)}
          aria-label={ver ? "Esconder senha" : "Mostrar senha"}
        >
          <IconeOlho aberto={ver} />
        </button>
      </div>
      {mostrarMedidor && valor.length > 0 && (
        <>
          <div className="medidor" aria-hidden>
            <i className={`f${f}`} style={{ width: `${(f / 4) * 100}%` }} />
          </div>
          <ul className="regras" aria-label="Requisitos da senha">
            {regrasSenha.map((x) => (
              <li key={x.id} className={x.ok(valor) ? "ok" : ""}>
                {x.texto}
              </li>
            ))}
          </ul>
        </>
      )}
      {erro && (
        <small className="erro" role="alert">
          {erro}
        </small>
      )}
    </div>
  );
}

/* ---------- visuais ---------- */
export const Skeleton = ({
  h = 20,
  w = "100%",
}: {
  h?: number;
  w?: string | number;
  r?: number;
}) => (
  <div
    className="skeleton"
    style={{ height: h, width: w, borderRadius: 6 }}
    aria-hidden
  />
);
export const CartoesSkeleton = ({
  n = 3,
  h = 190,
}: {
  n?: number;
  h?: number;
}) => (
  <div className="grade" aria-busy="true" aria-label="Carregando">
    {Array.from({ length: n }, (_, i) => (
      <div
        key={i}
        className="skeleton"
        style={{ height: h, borderRadius: 6 }}
      />
    ))}
  </div>
);

export function Vazio({
  titulo,
  texto,
  children,
}: {
  titulo: string;
  texto?: string;
  children?: ReactNode;
}) {
  return (
    <div className="vazio">
      <h3>{titulo}</h3>
      {texto && <p>{texto}</p>}
      {children}
    </div>
  );
}
export function ErroCarga({
  erro,
  tentar,
}: {
  erro: ApiError;
  tentar: () => void;
}) {
  return (
    <Vazio titulo="Não deu para carregar" texto={erro.message}>
      <Botao variante="suave" onClick={tentar}>
        Tentar de novo
      </Botao>
    </Vazio>
  );
}
export const Selo = ({
  cor,
  children,
}: {
  cor: string;
  children: ReactNode;
}) => <span className={`selo selo-${cor}`}>{children}</span>;

/** Cartão simples: borda fina, fundo liso. */
export function Cartao({
  children,
  className = "",
  inclinar: _inclinar,
  ...r
}: {
  children: ReactNode;
  className?: string;
  inclinar?: boolean;
} & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`cartao ${className}`} {...r}>
      {children}
    </div>
  );
}

/** Só agrupa o conteúdo, sem animação. */
export function Aparecer({
  children,
  className = "",
}: {
  children: ReactNode;
  i?: number;
  className?: string;
}) {
  return <div className={`envolve ${className}`}>{children}</div>;
}

/** Mostra o número já formatado. */
export function Contar({
  valor,
  formato,
}: {
  valor: number;
  formato: (n: number) => string;
}) {
  return <>{formato(valor)}</>;
}

/** Anel de progresso. */
export function Anel({ pct, tamanho = 88 }: { pct: number; tamanho?: number }) {
  const r = 38,
    c = 2 * Math.PI * r;
  return (
    <div
      className="anel"
      style={{ width: tamanho, height: tamanho }}
      role="img"
      aria-label={`${pct}% da meta`}
    >
      <svg viewBox="0 0 90 90">
        <circle cx="45" cy="45" r={r} className="anel-fundo" />
        <circle
          cx="45"
          cy="45"
          r={r}
          className="anel-barra"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(pct, 100) / 100)}
        />
      </svg>
      <b>{pct}%</b>
    </div>
  );
}
export const Barra = ({ pct }: { pct: number }) => (
  <div
    className="barra"
    role="progressbar"
    aria-valuenow={pct}
    aria-valuemin={0}
    aria-valuemax={100}
  >
    <i style={{ width: `${pct}%` }} />
  </div>
);

/* ---------- janela de confirmação ---------- */
export function Janela({
  aberta,
  titulo,
  onFechar,
  children,
  larga,
}: {
  aberta: boolean;
  titulo: string;
  onFechar: () => void;
  children: ReactNode;
  larga?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // onFechar costuma ser uma função nova a cada render; guardada em ref para o efeito
  // rodar só quando a janela abre ou fecha (senão o foco volta ao 1º campo a cada tecla).
  const fechar = useRef(onFechar);
  fechar.current = onFechar;
  useEffect(() => {
    if (!aberta) return;
    const antes = document.activeElement as HTMLElement | null;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") fechar.current();
    };
    document.addEventListener("keydown", tecla);
    document.body.style.overflow = "hidden";
    ref.current
      ?.querySelector<HTMLElement>("input,select,textarea,button")
      ?.focus();
    return () => {
      document.removeEventListener("keydown", tecla);
      document.body.style.overflow = "";
      antes?.focus();
    };
  }, [aberta]);
  if (!aberta) return null;
  return (
    <div
      className="fundo-janela"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onFechar();
      }}
    >
      <div
        className={`janela ${larga ? "larga" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        ref={ref}
      >
        <h2>{titulo}</h2>
        {children}
      </div>
    </div>
  );
}

export const errosDe = (e: unknown): Record<string, string> =>
  e instanceof ApiError ? e.campos : {};
export const msgDe = (e: unknown) =>
  e instanceof ApiError ? e.message : "Algo deu errado. Tente novamente.";
