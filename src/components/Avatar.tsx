import { urlImagem } from '../lib/api'

/** Foto de perfil ou, sem foto, a inicial do nome. */
export function Avatar({ nome, fotoUrl, tamanho = 40 }: { nome: string; fotoUrl?: string | null; tamanho?: number }) {
  const estilo = { width: tamanho, height: tamanho, fontSize: Math.round(tamanho * 0.42) }
  if (fotoUrl) return <img className="avatar" style={estilo} src={urlImagem(fotoUrl)} alt={`Foto de ${nome}`} />
  return <span className="avatar avatar-inicial" style={estilo} aria-hidden>{(nome.trim()[0] ?? '?').toUpperCase()}</span>
}
