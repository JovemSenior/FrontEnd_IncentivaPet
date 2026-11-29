/** Regra de senha do back-end: 8 a 72 caracteres, 1 maiúscula, 1 número e 1 caractere especial. */
export const regrasSenha = [
  {
    id: "tam",
    texto: "8 a 72 caracteres",
    ok: (s: string) => s.length >= 8 && s.length <= 72,
  },
  {
    id: "mai",
    texto: "1 letra maiúscula",
    ok: (s: string) => /[A-ZÀ-Ý]/.test(s),
  },
  { id: "num", texto: "1 número", ok: (s: string) => /[0-9]/.test(s) },
  {
    id: "esp",
    texto: "1 caractere especial (!@#$…)",
    ok: (s: string) => /[^A-Za-zÀ-ÿ0-9\s]/.test(s),
  },
];
export const senhaValida = (s: string) => regrasSenha.every((r) => r.ok(s));
export const forcaSenha = (s: string) => {
  const pts =
    regrasSenha.filter((r) => r.ok(s)).length + (s.length >= 12 ? 1 : 0);
  return Math.min(pts, 4); // 0..4
};
export const emailValido = (s: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

const DDDS = new Set([
  11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 24, 27, 28, 31, 32, 33, 34, 35,
  37, 38, 41, 42, 43, 44, 45, 46, 47, 48, 49, 51, 53, 54, 55, 61, 62, 63, 64,
  65, 66, 67, 68, 69, 71, 73, 74, 75, 77, 79, 81, 82, 83, 84, 85, 86, 87, 88,
  89, 91, 92, 93, 94, 95, 96, 97, 98, 99,
]);
/** Telefone brasileiro com DDD existente (mesma regra do servidor): celular 9 + 8 dígitos ou fixo de 8 dígitos. */
export const telefoneValido = (s: string) => {
  const t = s.trim();
  if (!/^\+?[0-9 ()\-]{10,20}$/.test(t)) return false;
  let d = t.replace(/\D/g, "");
  if (d.length >= 12 && d.startsWith("55")) d = d.slice(2);
  if (d.length !== 10 && d.length !== 11) return false;
  if (!DDDS.has(Number(d.slice(0, 2)))) return false;
  const n = d.slice(2);
  if (/^(\d)\1+$/.test(n)) return false;
  return n.length === 9 ? n[0] === "9" : n[0] >= "2";
};

/** CPF pelos dígitos verificadores (mesma regra do servidor). */
export function cpfValido(s: string): boolean {
  const d = s.replace(/\D/g, "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const dv = (n: number) => {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
    const r = (soma * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(9) === Number(d[9]) && dv(10) === Number(d[10]);
}

export const TIPOS_COMPROVANTE = ["image/jpeg", "image/png", "application/pdf"];
export const MAX_COMPROVANTE = 5 * 1024 * 1024;
export function validarComprovante(f: File): string | null {
  if (!TIPOS_COMPROVANTE.includes(f.type))
    return "Formato não aceito. Envie JPG, PNG ou PDF.";
  if (f.size > MAX_COMPROVANTE)
    return "O arquivo passa de 5 MB. Escolha um menor.";
  return null;
}

export const TIPOS_FOTO = ["image/jpeg", "image/png", "image/webp"];
export function validarFoto(f: File): string | null {
  if (!TIPOS_FOTO.includes(f.type))
    return "Formato não aceito. Envie JPG, PNG ou WEBP.";
  if (f.size > MAX_COMPROVANTE)
    return "A foto passa de 5 MB. Escolha uma menor.";
  return null;
}
