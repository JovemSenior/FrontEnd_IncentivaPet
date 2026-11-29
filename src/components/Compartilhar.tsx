import { useEffect, useRef, useState } from "react";
import { urlImagem } from "../lib/api";
import { useToast } from "./Toast";
import { Botao, Janela } from "./ui";

interface Props {
  /** Texto grande da imagem (ex.: "Maya está para adoção"). */
  titulo: string;
  /** Linha menor abaixo do título. */
  subtitulo?: string;
  /** Foto (caminho relativo da API) usada no topo da imagem. */
  foto?: string | null;
  /** Nome da casa, escrito no rodapé da imagem. */
  nomeCasa: string;
  /** Frase que acompanha o link ao compartilhar. */
  mensagem: string;
  /** Endereço que quem recebe vai abrir. */
  link: string;
  /** Nome do arquivo ao baixar a imagem. */
  arquivo?: string;
  rotulo?: string;
  pequeno?: boolean;
}

const L = 1080;
const A = 1350;
const ALTURA_FOTO = 780;

function quebrar(
  ctx: CanvasRenderingContext2D,
  texto: string,
  largura: number,
  maxLinhas: number,
): string[] {
  const palavras = texto.split(/\s+/);
  const linhas: string[] = [];
  let atual = "";
  for (const p of palavras) {
    const teste = atual ? `${atual} ${p}` : p;
    if (ctx.measureText(teste).width > largura && atual) {
      linhas.push(atual);
      atual = p;
    } else atual = teste;
  }
  if (atual) linhas.push(atual);
  if (linhas.length > maxLinhas) {
    const corte = linhas.slice(0, maxLinhas);
    corte[maxLinhas - 1] = corte[maxLinhas - 1].replace(/\s*\S*$/, "") + "...";
    return corte;
  }
  return linhas;
}

/** Desenha o cartão (foto no topo, título, nome da casa e chamada) e devolve a imagem em PNG. */
async function montarImagem(
  p: Pick<Props, "titulo" | "subtitulo" | "foto" | "nomeCasa">,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = L;
  canvas.height = A;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#12302E";
  ctx.fillRect(0, 0, L, A);

  let temFoto = false;
  if (p.foto) {
    try {
      const resp = await fetch(urlImagem(p.foto));
      const img = await createImageBitmap(await resp.blob());
      const escala = Math.max(L / img.width, ALTURA_FOTO / img.height);
      const w = img.width * escala;
      const h = img.height * escala;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, L, ALTURA_FOTO);
      ctx.clip();
      ctx.drawImage(img, (L - w) / 2, (ALTURA_FOTO - h) / 2, w, h);
      ctx.restore();
      temFoto = true;
    } catch {
      /* sem foto: segue só com o texto */
    }
  }
  if (!temFoto) {
    ctx.fillStyle = "#1b4a46";
    ctx.fillRect(0, 0, L, ALTURA_FOTO);
    ctx.fillStyle = "#F5B731";
    ctx.font = "700 150px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(p.nomeCasa, L / 2, ALTURA_FOTO / 2 + 40, L - 120);
  }
  ctx.fillStyle = "#F5B731";
  ctx.fillRect(0, ALTURA_FOTO, L, 10);

  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 66px Georgia, serif";
  const linhas = quebrar(ctx, p.titulo, L - 120, 3);
  let y = ALTURA_FOTO + 104;
  for (const l of linhas) {
    ctx.fillText(l, 60, y);
    y += 78;
  }
  if (p.subtitulo) {
    ctx.fillStyle = "#b9d3cf";
    ctx.font = "400 38px Arial, sans-serif";
    const sub = quebrar(ctx, p.subtitulo, L - 120, 2);
    y += 6;
    for (const l of sub) {
      ctx.fillText(l, 60, y);
      y += 48;
    }
  }

  ctx.fillStyle = "#F5B731";
  ctx.fillRect(60, A - 120, 8, 64);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 36px Arial, sans-serif";
  ctx.fillText(p.nomeCasa, 88, A - 94);
  ctx.fillStyle = "#b9d3cf";
  ctx.font = "400 28px Arial, sans-serif";
  ctx.fillText("Ajude pelo Incentiva Pet", 88, A - 58);

  return new Promise((ok, falha) =>
    canvas.toBlob((b) => (b ? ok(b) : falha(new Error("imagem"))), "image/png"),
  );
}

/** Botão que abre a janela de compartilhamento: imagem pronta + link, para Instagram, WhatsApp e outros. */
export function Compartilhar({
  titulo,
  subtitulo,
  foto,
  nomeCasa,
  mensagem,
  link,
  arquivo = "incentiva-pet",
  rotulo = "Compartilhar",
  pequeno,
}: Props) {
  const toast = useToast();
  const [aberta, setAberta] = useState(false);
  const [imagem, setImagem] = useState<Blob | null>(null);
  const [previa, setPrevia] = useState("");
  const [gerando, setGerando] = useState(false);
  const gerou = useRef(false);

  useEffect(() => {
    if (!aberta || gerou.current) return;
    gerou.current = true;
    setGerando(true);
    montarImagem({ titulo, subtitulo, foto, nomeCasa })
      .then((b) => {
        setImagem(b);
        setPrevia(URL.createObjectURL(b));
      })
      .catch(() => setImagem(null))
      .finally(() => setGerando(false));
  }, [aberta, titulo, subtitulo, foto, nomeCasa]);
  useEffect(
    () => () => {
      if (previa) URL.revokeObjectURL(previa);
    },
    [previa],
  );

  const msg = mensagem;
  const texto = `${msg.trim()}\n${link}`;
  const arq = () =>
    imagem ? new File([imagem], `${arquivo}.png`, { type: "image/png" }) : null;
  const podeNativo =
    typeof navigator !== "undefined" && typeof navigator.share === "function";
  const anexaImagem = (() => {
    const f = arq();
    return !!f && !!navigator.canShare?.({ files: [f] });
  })();

  const nativo = async () => {
    try {
      const f = arq();
      if (f && navigator.canShare?.({ files: [f] }))
        await navigator.share({ files: [f], text: texto });
      else await navigator.share({ text: msg.trim(), url: link });
    } catch {
      /* a pessoa fechou o menu */
    }
  };
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
      toast("Mensagem e link copiados.", "ok");
    } catch {
      toast("Não foi possível copiar. Copie o texto manualmente.", "erro");
    }
  };
  const baixar = () => {
    if (!imagem) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(imagem);
    a.download = `${arquivo}.png`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  return (
    <>
      <Botao
        type="button"
        variante="suave"
        pequeno={pequeno}
        onClick={() => setAberta(true)}
      >
        {rotulo}
      </Botao>
      <Janela
        aberta={aberta}
        titulo="Compartilhar"
        onFechar={() => setAberta(false)}
      >
        <div className="compartilhar">
          <div className="compartilhar-previa">
            {gerando && <span className="suave">Preparando a imagem...</span>}
            {!gerando && previa && (
              <img src={previa} alt="Imagem pronta para compartilhar" />
            )}
            {!gerando && !previa && (
              <span className="suave">
                Não foi possível montar a imagem, mas a mensagem e o link
                funcionam normalmente.
              </span>
            )}
          </div>
          <div className="compartilhar-texto">{texto}</div>
          <div className="linha-botoes">
            {podeNativo ? (
              <Botao type="button" onClick={nativo} disabled={gerando}>
                Compartilhar
              </Botao>
            ) : (
              <a
                className="btn btn-primario"
                href={`https://wa.me/?text=${encodeURIComponent(texto)}`}
                target="_blank"
                rel="noreferrer noopener"
              >
                <span>Enviar no WhatsApp</span>
              </a>
            )}
            <Botao type="button" variante="suave" onClick={copiar}>
              Copiar mensagem e link
            </Botao>
            <Botao
              type="button"
              variante="suave"
              onClick={baixar}
              disabled={!imagem}
            >
              Baixar imagem
            </Botao>
          </div>
          {podeNativo && !gerando && imagem && !anexaImagem && (
            <small className="suave">
              Este navegador envia só a mensagem e o link, sem a imagem. Use
              Baixar imagem e anexe onde for postar (no celular a imagem vai
              junto).
            </small>
          )}
          {!podeNativo && (
            <small className="suave">
              Este navegador não abre o menu de compartilhar. Baixe a imagem e
              anexe junto com a mensagem onde for postar.
            </small>
          )}
        </div>
      </Janela>
    </>
  );
}
