export type Tipo = "DOADOR" | "RESPONSAVEL";
export type StatusDoacao =
  | "REGISTRADA"
  | "CONFIRMADA"
  | "NAO_RECEBIDA"
  | "RECUSADA";
export type StatusItem = "ABERTO" | "PARCIAL" | "ATENDIDO" | "ENCERRADO";
export type Forma = "PIX" | "ENTREGA" | "CORREIOS";
export type Unidade = "R$" | "kg" | "un";
export type EstadoConservacao = "NOVO" | "BOM" | "USADO";
export type Especie = "GATO" | "CACHORRO" | "OUTRO";
export type CanalAviso = "EMAIL" | "TELEGRAM" | "AMBOS";
export type SexoAnimal = "MACHO" | "FEMEA" | "NAO_INFORMADO";

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  telefone: string | null;
  tipo: Tipo;
  emailVerificado: boolean;
  cpfInformado: boolean;
  /** relativa à API: use urlImagem() */
  fotoUrl: string | null;
  canalAviso: CanalAviso;
  telegramVinculado: boolean;
  mostrarEmail: boolean;
  mostrarTelefone: boolean;
}
export interface AuthResponse {
  token: string;
  tipoToken: string;
  expiraEmSegundos: number;
  usuario: Usuario;
}
export interface CasaPublica {
  nome: string;
  descricao: string;
  fotoUrl: string | null;
  cidade: string;
  estado: string;
}
export interface CasaPet extends CasaPublica {
  id: number;
  bairro: string | null;
  exibirBairro: boolean;
  chavePix: string;
  telefoneContato: string;
  instagram: string | null;
  validadeMinimaDias: number;
}
export interface Categoria {
  id: number;
  nome: string;
  unidadePadrao: Unidade;
  exigeValidade: boolean;
}
/**
 * Progresso separado: `recebido` = unidades que chegaram (ou R$ nas necessidades em dinheiro);
 * `valorArrecadado` = dinheiro destinado ao produto. Os dois contam só doações confirmadas.
 */
export interface ItemFalta {
  id: number;
  categoriaId: number;
  categoria: string;
  titulo: string;
  descricao: string | null;
  meta: number;
  unidade: Unidade;
  recebido: number;
  percentual: number;
  status: StatusItem;
  dataCriacao: string;
  podeAjudar: boolean;
  faltam: number;
  valorEstimado: number | null;
  metaValor: number | null;
  valorArrecadado: number;
  percentualValor: number;
  faltamValor: number | null;
  aceitaProduto: boolean;
  aceitaDinheiro: boolean;
  /** relativa à API: use urlImagem() */
  fotoUrl: string | null;
}
export interface Doacao {
  id: number;
  doadorNome: string | null;
  categoriaId: number;
  categoria: string;
  itemFaltaId: number | null;
  itemTitulo: string | null;
  descricaoItem: string | null;
  quantidade: number | null;
  unidade: string | null;
  valor: number | null;
  forma: Forma;
  status: StatusDoacao;
  observacao: string | null;
  dataDoacao: string;
  dataConfirmacao: string | null;
  temComprovante: boolean;
  comprovanteUrl: string | null;
  estadoConservacao: EstadoConservacao | null;
  avulsa: boolean;
  /** AAAA-MM-DD */
  validade: string | null;
  temFotoItem: boolean;
  fotoItemUrl: string | null;
  motivoRecusa: string | null;
  doadorId: number | null;
}
export interface ConfigPublica {
  telegramAtivo: boolean;
  chatAtivo: boolean;
  captchaAtivo: boolean;
}
export interface DoadorResumo {
  id: number;
  nome: string;
  email: string;
  fotoUrl: string | null;
  dataCadastro: string;
  emailVerificado: boolean;
  bloqueado: boolean;
}
export interface EventoDoador {
  acao: string;
  detalhe: string | null;
  criadoEm: string;
}
export interface DoadorFicha {
  id: number;
  nome: string;
  email: string | null;
  telefone: string | null;
  fotoUrl: string | null;
  dataCadastro: string;
  emailVerificado: boolean;
  cpfInformado: boolean;
  bloqueado: boolean;
  motivoBloqueio: string | null;
  bloqueadoEm: string | null;
  confirmadas: number;
  aguardando: number;
  recusadas: number;
  naoRecebidas: number;
  totalEmDinheiro: number;
  doacoesRecentes: Doacao[];
  historico: EventoDoador[];
}
export interface PixInfo {
  copiaECola: string;
  chave: string;
}
export interface MensagemChat {
  papel: "user" | "assistant";
  texto: string;
}
export interface Pagina<T> {
  conteudo: T[];
  pagina: number;
  tamanho: number;
  total: number;
  totalPaginas: number;
}
export interface TotalCategoria {
  categoriaId: number;
  categoria: string;
  unidade: string;
  totalConfirmado: number;
}
export interface Resumo {
  totais: TotalCategoria[];
  aguardandoConferencia: number;
  necessidades: ItemFalta[];
}

/** `url` é relativa à API: use urlImagem() de lib/api para montar o endereço completo. */
export interface Foto {
  id: number;
  url: string;
}
export interface Animal {
  id: number;
  nome: string;
  especie: Especie;
  sexo: SexoAnimal;
  idade: string | null;
  castrado: boolean;
  vacinado: boolean;
  descricao: string;
  informacoes: string | null;
  dataCadastro: string;
  fotos: Foto[];
}
export interface Publicacao {
  id: number;
  titulo: string;
  texto: string;
  animalId: number | null;
  animalNome: string | null;
  dataPublicacao: string;
  fotos: Foto[];
}
