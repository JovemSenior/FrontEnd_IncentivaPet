import type * as T from "../types";

export const API_URL = (
  (import.meta.env.VITE_API_URL as string | undefined) ??
  "https://backendpet-kz3z.onrender.com"
).replace(/\/$/, "");

/** Erro padrão da API: { status, codigo, mensagem, campos } (ver GlobalExceptionHandler do back-end). */
/** Deixa os textos da API no mesmo padrão da tela: sem hífen nem travessão. */
const limpaTexto = (t: string) =>
  t
    .replace(/e-mail/gi, (m) => (m[0] === "E" ? "Email" : "email"))
    .replace(/\s[—–-]\s/g, ", ")
    .replace(/(\p{L})-(\p{L})/gu, "$1 $2");

/** Monta o endereço completo de uma foto (a API devolve só o caminho). Links https externos passam direto. */
export const urlImagem = (caminho: string) =>
  /^https?:\/\//.test(caminho) ? caminho : API_URL + caminho;

export class ApiError extends Error {
  status: number;
  codigo: string;
  campos: Record<string, string>;
  retryAfter?: number;
  constructor(
    status: number,
    codigo: string,
    mensagem: string,
    campos: Record<string, string> = {},
    retryAfter?: number,
  ) {
    super(limpaTexto(mensagem));
    this.status = status;
    this.codigo = codigo;
    this.campos = campos;
    this.retryAfter = retryAfter;
  }
}

/*
 * Sessão: o token fica em memória e em sessionStorage (some ao fechar a aba).
 * Não usamos localStorage para o token: ele ficaria guardado por muito mais tempo no navegador.
 */
const KEY = "ip_sessao";
let token: string | null = null;
let expiraEm = 0;
let aoExpirar: (() => void) | null = null;

try {
  const raw = sessionStorage.getItem(KEY);
  if (raw) {
    const s = JSON.parse(raw) as { t: string; e: number };
    if (s.e > Date.now()) {
      token = s.t;
      expiraEm = s.e;
    } else sessionStorage.removeItem(KEY);
  }
} catch {
  /* sem sessionStorage: segue só em memória */
}

export const sessao = {
  temToken: () => !!token && expiraEm > Date.now(),
  expiraEm: () => expiraEm,
  salvar(t: string, segundos: number) {
    token = t;
    expiraEm = Date.now() + segundos * 1000;
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ t: token, e: expiraEm }));
    } catch {
      /* ok */
    }
  },
  limpar() {
    token = null;
    expiraEm = 0;
    try {
      sessionStorage.removeItem(KEY);
    } catch {
      /* ok */
    }
  },
  aoReceber401(fn: () => void) {
    aoExpirar = fn;
  },
};

interface Opcoes {
  method?: string;
  json?: unknown;
  form?: FormData;
  auth?: boolean;
}

async function chamar(path: string, o: Opcoes = {}): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (o.auth !== false && token) headers.Authorization = `Bearer ${token}`;
  let body: BodyInit | undefined;
  if (o.form) body = o.form;
  else if (o.json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(o.json);
  }

  let resp: Response;
  try {
    resp = await fetch(API_URL + path, {
      method: o.method ?? "GET",
      headers,
      body,
    });
  } catch {
    throw new ApiError(
      0,
      "REDE",
      "Não foi possível falar com o servidor. Confira se o servidor está rodando e tente de novo.",
    );
  }
  if (resp.ok) return resp;

  let dados: {
    codigo?: string;
    mensagem?: string;
    campos?: Record<string, string>;
  } = {};
  try {
    dados = await resp.json();
  } catch {
    /* corpo vazio */
  }
  const retry = Number(resp.headers.get("Retry-After")) || undefined;

  if (resp.status === 401 && o.auth !== false && token) aoExpirar?.();
  const padrao: Record<number, string> = {
    400: "Confira os dados informados.",
    401: "Sua sessão terminou. Entre novamente.",
    403: "Você não tem permissão para fazer isso.",
    404: "Não encontramos o que você procurou.",
    429: "Muitas tentativas em pouco tempo. Aguarde um instante e tente de novo.",
  };
  const msg =
    resp.status === 429
      ? padrao[429]
      : dados.mensagem ||
        padrao[resp.status] ||
        "Algo deu errado. Tente novamente em instantes.";
  throw new ApiError(
    resp.status,
    dados.codigo ?? "ERRO",
    msg,
    dados.campos ?? {},
    retry,
  );
}

async function json<R>(path: string, o?: Opcoes): Promise<R> {
  const r = await chamar(path, o);
  if (r.status === 204) return undefined as R;
  return (await r.json()) as R;
}

export interface FiltroResp {
  status?: string;
  categoriaId?: number;
  pagina?: number;
  tamanho?: number;
}
const qs = (p: Record<string, string | number | undefined>) => {
  const u = new URLSearchParams();
  Object.entries(p).forEach(([k, v]) => {
    if (v !== undefined && v !== "") u.set(k, String(v));
  });
  const s = u.toString();
  return s ? `?${s}` : "";
};

export const api = {
  // públicas
  casaPublica: () =>
    json<T.CasaPublica>("/api/publico/casa-pet", { auth: false }),
  cadastro: (b: {
    nome: string;
    email: string;
    senha: string;
    telefone: string;
    cpf: string;
    aceitouTermo: boolean;
    turnstileToken?: string;
  }) =>
    json<T.AuthResponse>("/api/auth/cadastro", {
      method: "POST",
      json: b,
      auth: false,
    }),
  login: (b: { email: string; senha: string }) =>
    json<T.AuthResponse>("/api/auth/login", {
      method: "POST",
      json: b,
      auth: false,
    }),
  esqueciSenha: (email: string) =>
    json<{ mensagem: string }>("/api/auth/esqueci-senha", {
      method: "POST",
      json: { email },
      auth: false,
    }),
  redefinirSenha: (token: string, novaSenha: string) =>
    json<{ mensagem: string }>("/api/auth/redefinir-senha", {
      method: "POST",
      json: { token, novaSenha },
      auth: false,
    }),

  publicacao: (id: number) =>
    json<T.Publicacao>(`/api/publico/publicacoes/${id}`, { auth: false }),
  config: () => json<T.ConfigPublica>("/api/publico/config", { auth: false }),
  chat: (mensagens: T.MensagemChat[]) =>
    json<{ resposta: string }>("/api/publico/chat", {
      method: "POST",
      json: { mensagens },
    }),

  // conta
  salvarCpf: (cpf: string) =>
    json<T.Usuario>("/api/me/cpf", { method: "PUT", json: { cpf } }),
  trocarFoto: (arquivo: File) => {
    const f = new FormData();
    f.append("foto", arquivo);
    return json<T.Usuario>("/api/me/foto", { method: "POST", form: f });
  },
  removerFotoPerfil: () =>
    json<T.Usuario>("/api/me/foto", { method: "DELETE" }),
  salvarPrivacidade: (mostrarEmail: boolean, mostrarTelefone: boolean) =>
    json<T.Usuario>("/api/me/privacidade", {
      method: "PUT",
      json: { mostrarEmail, mostrarTelefone },
    }),
  salvarAvisos: (canal: T.CanalAviso) =>
    json<T.Usuario>("/api/me/avisos", { method: "PUT", json: { canal } }),
  conectarTelegram: () =>
    json<{ link: string; validoPorMinutos: number }>(
      "/api/me/telegram/conectar",
      {
        method: "POST",
      },
    ),
  desconectarTelegram: () =>
    json<T.Usuario>("/api/me/telegram", { method: "DELETE" }),
  pix: (valor?: number) => json<T.PixInfo>("/api/doacoes/pix" + qs({ valor })),
  me: () => json<T.Usuario>("/api/me"),
  atualizarConta: (b: { nome: string; telefone: string }) =>
    json<T.Usuario>("/api/me", { method: "PUT", json: b }),
  alterarSenha: (b: { senhaAtual: string; novaSenha: string }) =>
    json<T.AuthResponse>("/api/me/senha", { method: "POST", json: b }),
  logout: () => json<void>("/api/me/logout", { method: "POST" }),
  verificarEmail: (codigo: string) =>
    json<{ mensagem: string }>("/api/me/email/verificar", {
      method: "POST",
      json: { codigo },
    }),
  reenviarCodigo: () =>
    json<{ mensagem: string }>("/api/me/email/reenviar", { method: "POST" }),
  excluirConta: (senha?: string) =>
    json<void>("/api/me", { method: "DELETE", json: { senha: senha ?? null } }),

  // casa, categorias, estante
  casa: () => json<T.CasaPet>("/api/casa-pet"),
  fotoCasa: (arquivo: File) => {
    const f = new FormData();
    f.append("foto", arquivo);
    return json<T.CasaPet>("/api/casa-pet/foto", { method: "POST", form: f });
  },
  removerFotoCasa: () =>
    json<T.CasaPet>("/api/casa-pet/foto", { method: "DELETE" }),
  salvarCasa: (b: Omit<T.CasaPet, "id" | "fotoUrl">) =>
    json<T.CasaPet>("/api/casa-pet", { method: "PUT", json: b }),
  categorias: () => json<T.Categoria[]>("/api/categorias"),
  itens: (status?: string) =>
    json<T.ItemFalta[]>("/api/itens" + qs({ status })),
  criarItem: (b: {
    categoriaId: number;
    titulo: string;
    descricao?: string;
    meta: number;
    unidade: string;
    valorEstimado?: number;
    metaValor?: number;
  }) => json<T.ItemFalta>("/api/itens", { method: "POST", json: b }),
  fotoItem: (id: number, arquivo: File) => {
    const f = new FormData();
    f.append("foto", arquivo);
    return json<T.ItemFalta>(`/api/itens/${id}/foto`, {
      method: "POST",
      form: f,
    });
  },
  removerFotoItem: (id: number) =>
    json<T.ItemFalta>(`/api/itens/${id}/foto`, { method: "DELETE" }),
  editarItem: (
    id: number,
    b: {
      titulo: string;
      descricao?: string;
      meta: number;
      valorEstimado?: number;
      metaValor?: number;
    },
  ) => json<T.ItemFalta>(`/api/itens/${id}`, { method: "PUT", json: b }),
  encerrarItem: (id: number) =>
    json<T.ItemFalta>(`/api/itens/${id}/encerrar`, { method: "PATCH" }),
  reabrirItem: (id: number) =>
    json<T.ItemFalta>(`/api/itens/${id}/reabrir`, { method: "PATCH" }),
  removerItem: (id: number) =>
    json<void>(`/api/itens/${id}`, { method: "DELETE" }),

  // animais e publicações: leitura pública, gerenciamento só da responsável
  animais: () => json<T.Animal[]>("/api/publico/animais", { auth: false }),
  criarAnimal: (b: object) =>
    json<T.Animal>("/api/responsavel/animais", { method: "POST", json: b }),
  editarAnimal: (id: number, b: object) =>
    json<T.Animal>(`/api/responsavel/animais/${id}`, {
      method: "PUT",
      json: b,
    }),
  removerAnimal: (id: number) =>
    json<void>(`/api/responsavel/animais/${id}`, { method: "DELETE" }),
  /** Uma foto por chamada (o servidor aceita a parte "foto"). */
  fotoAnimal: (id: number, arquivo: File) => {
    const f = new FormData();
    f.append("foto", arquivo);
    return json<T.Animal>(`/api/responsavel/animais/${id}/fotos`, {
      method: "POST",
      form: f,
    });
  },
  removerFotoAnimal: (id: number, fotoId: number) =>
    json<T.Animal>(`/api/responsavel/animais/${id}/fotos/${fotoId}`, {
      method: "DELETE",
    }),

  publicacoes: (pagina = 0, tamanho = 6) =>
    json<T.Pagina<T.Publicacao>>(
      "/api/publico/publicacoes" + qs({ pagina, tamanho }),
      { auth: false },
    ),
  criarPublicacao: (b: object) =>
    json<T.Publicacao>("/api/responsavel/publicacoes", {
      method: "POST",
      json: b,
    }),
  editarPublicacao: (id: number, b: object) =>
    json<T.Publicacao>(`/api/responsavel/publicacoes/${id}`, {
      method: "PUT",
      json: b,
    }),
  removerPublicacao: (id: number) =>
    json<void>(`/api/responsavel/publicacoes/${id}`, { method: "DELETE" }),
  fotoPublicacao: (id: number, arquivo: File) => {
    const f = new FormData();
    f.append("foto", arquivo);
    return json<T.Publicacao>(`/api/responsavel/publicacoes/${id}/fotos`, {
      method: "POST",
      form: f,
    });
  },
  removerFotoPublicacao: (id: number, fotoId: number) =>
    json<T.Publicacao>(`/api/responsavel/publicacoes/${id}/fotos/${fotoId}`, {
      method: "DELETE",
    }),

  // doações
  registrarDoacao: (
    dados: object,
    comprovante?: File | null,
    foto?: File | null,
  ) => {
    const f = new FormData();
    f.append(
      "dados",
      new Blob([JSON.stringify(dados)], { type: "application/json" }),
    );
    if (comprovante) f.append("comprovante", comprovante);
    if (foto) f.append("foto", foto);
    return json<T.Doacao>("/api/doacoes", { method: "POST", form: f });
  },
  minhasDoacoes: (pagina = 0) =>
    json<T.Pagina<T.Doacao>>(
      "/api/doacoes/minhas" + qs({ pagina, tamanho: 20 }),
    ),
  /** O comprovante exige o token, então baixamos como arquivo (blob). Quem chama mostra num pop-up e libera a url ao fechar. */
  async baixarComprovante(id: number): Promise<{ url: string; tipo: string }> {
    const r = await chamar(`/api/doacoes/${id}/comprovante`);
    const blob = await r.blob();
    return { url: URL.createObjectURL(blob), tipo: blob.type };
  },

  async baixarFotoItem(id: number): Promise<{ url: string; tipo: string }> {
    const r = await chamar(`/api/doacoes/${id}/foto-item`);
    const blob = await r.blob();
    return { url: URL.createObjectURL(blob), tipo: blob.type };
  },

  // responsável
  recusar: (id: number, motivo: string) =>
    json<T.Doacao>(`/api/responsavel/doacoes/${id}/recusar`, {
      method: "PATCH",
      json: { motivo },
    }),
  doadores: (busca?: string, pagina = 0) =>
    json<T.Pagina<T.DoadorResumo>>(
      "/api/responsavel/doadores" + qs({ busca, pagina, tamanho: 20 }),
    ),
  doador: (id: number) =>
    json<T.DoadorFicha>(`/api/responsavel/doadores/${id}`),
  bloquearDoador: (id: number, motivo: string) =>
    json<T.DoadorFicha>(`/api/responsavel/doadores/${id}/bloquear`, {
      method: "POST",
      json: { motivo },
    }),
  desbloquearDoador: (id: number) =>
    json<T.DoadorFicha>(`/api/responsavel/doadores/${id}/desbloquear`, {
      method: "POST",
    }),
  async baixarRelatorio(ano: number, mes: number): Promise<string> {
    const r = await chamar(`/api/responsavel/relatorio${qs({ ano, mes })}`);
    return URL.createObjectURL(await r.blob());
  },
  doacoesResp: (f: FiltroResp) =>
    json<T.Pagina<T.Doacao>>(
      "/api/responsavel/doacoes" + qs({ ...f, tamanho: f.tamanho ?? 20 }),
    ),
  confirmar: (id: number, ajuste?: { valor?: number; quantidade?: number }) =>
    json<T.Doacao>(`/api/responsavel/doacoes/${id}/confirmar`, {
      method: "PATCH",
      json: ajuste ?? {},
    }),
  naoRecebida: (id: number) =>
    json<T.Doacao>(`/api/responsavel/doacoes/${id}/nao-recebida`, {
      method: "PATCH",
    }),
  doacaoExterna: (b: object) =>
    json<T.Doacao>("/api/responsavel/doacoes", { method: "POST", json: b }),
  resumo: () => json<T.Resumo>("/api/responsavel/resumo"),
};
