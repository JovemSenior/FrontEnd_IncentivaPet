import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../components/Auth";
import { useToast } from "../components/Toast";
import { Avatar } from "../components/Avatar";
import {
  Botao,
  Campo,
  CampoSenha,
  Janela,
  Selo,
  Seletor,
  errosDe,
  msgDe,
  useCarregar,
} from "../components/ui";
import { api } from "../lib/api";
import { canalNome, mascaraCpf, mascaraTelefone } from "../lib/format";
import {
  cpfValido,
  senhaValida,
  telefoneValido,
  validarFoto,
} from "../lib/validators";
import type { CanalAviso } from "../types";

export default function Conta() {
  const { usuario, atualizar, entrar, sair } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const loc = useLocation();
  const u = usuario!;
  const [nome, setNome] = useState(u.nome);
  const [tel, setTel] = useState(u.telefone ? mascaraTelefone(u.telefone) : "");
  const [errosDados, setErrosDados] = useState<Record<string, string>>({});
  const [salvando, setSalvando] = useState(false);

  const [codigo, setCodigo] = useState("");
  const [erroCodigo, setErroCodigo] = useState("");
  const [verificando, setVerificando] = useState(false);
  const [reenviando, setReenviando] = useState(false);

  const [atual, setAtual] = useState("");
  const [nova, setNova] = useState("");
  const [errosSenha, setErrosSenha] = useState<Record<string, string>>({});
  const [trocando, setTrocando] = useState(false);

  const [excluir, setExcluir] = useState(false);
  const [senhaExc, setSenhaExc] = useState("");
  const [erroExc, setErroExc] = useState("");
  const [excluindo, setExcluindo] = useState(false);

  const [cpf, setCpf] = useState("");
  const [erroCpf, setErroCpf] = useState("");
  const [salvandoCpf, setSalvandoCpf] = useState(false);

  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const inputFoto = useRef<HTMLInputElement>(null);

  const config = useCarregar(() => api.config(), []);
  const [canal, setCanal] = useState<CanalAviso>(u.canalAviso);
  const [salvandoCanal, setSalvandoCanal] = useState(false);
  const [salvandoPriv, setSalvandoPriv] = useState(false);
  const [linkTelegram, setLinkTelegram] = useState<{
    link: string;
    validoPorMinutos: number;
  } | null>(null);
  const [gerandoLink, setGerandoLink] = useState(false);

  // enquanto espera a pessoa apertar Iniciar no Telegram, pergunta ao servidor de poucos em poucos segundos
  useEffect(() => {
    if (!linkTelegram || u.telegramVinculado) return;
    const t = window.setInterval(() => {
      api
        .me()
        .then((x) => {
          if (x.telegramVinculado) {
            atualizar(x);
            setLinkTelegram(null);
            toast("Telegram conectado!", "ok");
          }
        })
        .catch(() => undefined);
    }, 4000);
    const fim = window.setTimeout(
      () => setLinkTelegram(null),
      linkTelegram.validoPorMinutos * 60_000,
    );
    return () => {
      window.clearInterval(t);
      window.clearTimeout(fim);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkTelegram, u.telegramVinculado]);

  useEffect(() => {
    if (loc.hash === "#cpf")
      document.getElementById("cpf")?.scrollIntoView({ block: "center" });
  }, [loc.hash]);
  useEffect(() => {
    if (loc.hash === "#verificar")
      document.getElementById("verificar")?.scrollIntoView({ block: "center" });
  }, [loc.hash]);

  const salvarDados = async (ev: FormEvent) => {
    ev.preventDefault();
    const c: Record<string, string> = {};
    if (nome.trim().length < 2) c.nome = "Informe seu nome.";
    if (!telefoneValido(tel)) c.telefone = "Informe o telefone com DDD.";
    setErrosDados(c);
    if (Object.keys(c).length) return;
    setSalvando(true);
    try {
      atualizar(await api.atualizarConta({ nome: nome.trim(), telefone: tel }));
      toast("Dados atualizados.", "ok");
    } catch (e) {
      setErrosDados(errosDe(e));
      toast(msgDe(e), "erro");
    } finally {
      setSalvando(false);
    }
  };

  const trocarFoto = async (arq: File | undefined) => {
    if (!arq) return;
    const m = validarFoto(arq);
    if (m) {
      toast(m, "erro");
      return;
    }
    setEnviandoFoto(true);
    try {
      atualizar(await api.trocarFoto(arq));
      toast("Foto atualizada.", "ok");
    } catch (e) {
      toast(msgDe(e), "erro");
    } finally {
      setEnviandoFoto(false);
      if (inputFoto.current) inputFoto.current.value = "";
    }
  };
  const tirarFoto = async () => {
    setEnviandoFoto(true);
    try {
      atualizar(await api.removerFotoPerfil());
      toast("Foto removida.", "ok");
    } catch (e) {
      toast(msgDe(e), "erro");
    } finally {
      setEnviandoFoto(false);
    }
  };

  const salvarCpf = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!cpfValido(cpf)) {
      setErroCpf("CPF inválido. Confira os números.");
      return;
    }
    setErroCpf("");
    setSalvandoCpf(true);
    try {
      atualizar(await api.salvarCpf(cpf));
      setCpf("");
      toast("CPF salvo. Agora você já pode doar.", "ok");
    } catch (e) {
      setErroCpf(msgDe(e));
    } finally {
      setSalvandoCpf(false);
    }
  };

  const salvarCanal = async (novo: CanalAviso) => {
    setCanal(novo);
    setSalvandoCanal(true);
    try {
      atualizar(await api.salvarAvisos(novo));
      toast("Avisos atualizados.", "ok");
    } catch (e) {
      setCanal(u.canalAviso);
      toast(msgDe(e), "erro");
    } finally {
      setSalvandoCanal(false);
    }
  };
  const mudarPrivacidade = async (email: boolean, telefone: boolean) => {
    setSalvandoPriv(true);
    try {
      atualizar(await api.salvarPrivacidade(email, telefone));
      toast("Privacidade atualizada.", "ok");
    } catch (e) {
      toast(msgDe(e), "erro");
    } finally {
      setSalvandoPriv(false);
    }
  };
  const conectarTelegram = async () => {
    setGerandoLink(true);
    try {
      setLinkTelegram(await api.conectarTelegram());
    } catch (e) {
      toast(msgDe(e), "erro");
    } finally {
      setGerandoLink(false);
    }
  };
  const desconectarTelegram = async () => {
    try {
      const x = await api.desconectarTelegram();
      atualizar(x);
      setCanal(x.canalAviso);
      toast("Telegram desconectado.", "ok");
    } catch (e) {
      toast(msgDe(e), "erro");
    }
  };

  const confirmarEmail = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!/^\d{6}$/.test(codigo)) {
      setErroCodigo("O código tem 6 números.");
      return;
    }
    setErroCodigo("");
    setVerificando(true);
    try {
      await api.verificarEmail(codigo);
      atualizar(await api.me());
      setCodigo("");
      toast("Email confirmado! Agora você já pode doar.", "ok");
    } catch (e) {
      setErroCodigo(msgDe(e));
    } finally {
      setVerificando(false);
    }
  };
  const reenviar = async () => {
    setReenviando(true);
    try {
      toast((await api.reenviarCodigo()).mensagem, "ok");
    } catch (e) {
      toast(msgDe(e), "erro");
    } finally {
      setReenviando(false);
    }
  };

  const trocarSenha = async (ev: FormEvent) => {
    ev.preventDefault();
    const c: Record<string, string> = {};
    if (!atual) c.senhaAtual = "Informe a senha atual.";
    if (!senhaValida(nova))
      c.novaSenha = "A nova senha não atende a todos os requisitos.";
    setErrosSenha(c);
    if (Object.keys(c).length) return;
    setTrocando(true);
    try {
      entrar(await api.alterarSenha({ senhaAtual: atual, novaSenha: nova }));
      setAtual("");
      setNova("");
      toast("Senha alterada.", "ok");
    } catch (e) {
      setErrosSenha({ ...errosDe(e), geral: msgDe(e) });
    } finally {
      setTrocando(false);
    }
  };

  const excluirConta = async () => {
    setErroExc("");
    setExcluindo(true);
    try {
      await api.excluirConta(senhaExc || undefined);
      await sair();
      toast("Conta excluída. Obrigado por ter ajudado.", "ok");
      nav("/", { replace: true });
    } catch (e) {
      setErroExc(msgDe(e));
    } finally {
      setExcluindo(false);
    }
  };

  return (
    <div className="pagina estreita larga-md">
      <h1>Minha conta</h1>
      <p className="suave">
        <Selo cor={u.tipo === "RESPONSAVEL" ? "teal" : "gray"}>
          {u.tipo === "RESPONSAVEL" ? "Responsável" : "Doador(a)"}
        </Selo>
      </p>

      <div className="painel-caixa">
        <h2>Foto de perfil</h2>
        <div className="foto-perfil">
          <Avatar nome={u.nome} fotoUrl={u.fotoUrl} tamanho={72} />
          <div className="linha-botoes">
            <input
              ref={inputFoto}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={(e) => trocarFoto(e.target.files?.[0])}
            />
            <Botao
              type="button"
              variante="suave"
              carregando={enviandoFoto}
              onClick={() => inputFoto.current?.click()}
            >
              {u.fotoUrl ? "Trocar foto" : "Escolher foto"}
            </Botao>
            {u.fotoUrl && (
              <Botao
                type="button"
                variante="fantasma"
                disabled={enviandoFoto}
                onClick={tirarFoto}
              >
                Remover foto
              </Botao>
            )}
          </div>
        </div>
        <small className="suave">
          JPG, PNG ou WEBP, até 5 MB. A foto é reduzida automaticamente.
        </small>
      </div>

      <form className="painel-caixa" onSubmit={salvarDados} noValidate>
        <h2>Meus dados</h2>
        <Campo
          label="Nome"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          erro={errosDados.nome}
          maxLength={120}
        />
        <Campo
          label="Email"
          value={u.email}
          readOnly
          dica="O email não pode ser alterado."
        />
        {u.tipo === "DOADOR" && (
          <label className="check check-privacidade">
            <input
              type="checkbox"
              checked={u.mostrarEmail}
              disabled={salvandoPriv}
              onChange={(e) =>
                mudarPrivacidade(e.target.checked, u.mostrarTelefone)
              }
            />
            <span>Permitir que a responsável veja meu email</span>
          </label>
        )}
        <Campo
          label="Telefone (com DDD)"
          inputMode="tel"
          value={tel}
          onChange={(e) => setTel(mascaraTelefone(e.target.value))}
          erro={errosDados.telefone}
          dica={
            !u.telefone
              ? "Precisamos do seu telefone para contato sobre doações."
              : undefined
          }
        />
        {u.tipo === "DOADOR" && (
          <label className="check check-privacidade">
            <input
              type="checkbox"
              checked={u.mostrarTelefone}
              disabled={salvandoPriv}
              onChange={(e) =>
                mudarPrivacidade(u.mostrarEmail, e.target.checked)
              }
            />
            <span>Permitir que a responsável veja meu telefone</span>
          </label>
        )}
        <Botao type="submit" carregando={salvando}>
          Salvar
        </Botao>
      </form>

      {u.tipo === "DOADOR" && (
        <form className="painel-caixa" id="cpf" onSubmit={salvarCpf} noValidate>
          <h2>CPF {u.cpfInformado && <Selo cor="green">Informado</Selo>}</h2>
          {u.cpfInformado ? (
            <p className="suave">
              Seu CPF já está cadastrado. Ele fica guardado só de forma
              criptografada e ninguém consegue ver o número, nem a responsável.
            </p>
          ) : (
            <>
              <p className="suave">
                O CPF é pedido uma única vez, para evitar contas repetidas e
                fraudes. Ele é transformado em um código irreversível: o número
                em si não fica salvo e não aparece para ninguém.
              </p>
              <Campo
                label="CPF"
                inputMode="numeric"
                autoComplete="off"
                value={cpf}
                onChange={(e) => setCpf(mascaraCpf(e.target.value))}
                erro={erroCpf}
                placeholder="000.000.000-00"
              />
              <Botao type="submit" carregando={salvandoCpf}>
                Salvar CPF
              </Botao>
            </>
          )}
        </form>
      )}

      <div className="painel-caixa" id="avisos">
        <h2>Como quero receber avisos</h2>
        <p className="suave">
          {u.tipo === "RESPONSAVEL"
            ? "Avisos de novas doações, resumo da semana e lembretes."
            : "Avisos sobre o andamento das suas doações."}
        </p>
        <Seletor
          label="Receber por"
          value={canal}
          disabled={salvandoCanal}
          onChange={(e) => salvarCanal(e.target.value as CanalAviso)}
          dica={
            canal !== "EMAIL" && !u.telegramVinculado
              ? "Conecte o Telegram abaixo. Enquanto isso, os avisos vão por email."
              : undefined
          }
        >
          <option value="EMAIL">{canalNome.EMAIL}</option>
          {config.dados?.telegramAtivo && (
            <option value="TELEGRAM">{canalNome.TELEGRAM}</option>
          )}
          {config.dados?.telegramAtivo && (
            <option value="AMBOS">{canalNome.AMBOS}</option>
          )}
        </Seletor>
        {config.dados?.telegramAtivo &&
          (u.telegramVinculado ? (
            <div className="linha-botoes">
              <Selo cor="green">Telegram conectado</Selo>
              <Botao
                type="button"
                variante="fantasma"
                pequeno
                onClick={desconectarTelegram}
              >
                Desconectar
              </Botao>
            </div>
          ) : (
            <div>
              <ol className="passos">
                <li>Clique em “Conectar Telegram”.</li>
                <li>
                  Abra o link que aparecer. O Telegram abre a conversa com o
                  nosso bot.
                </li>
                <li>
                  Aperte o botão Iniciar (Start). Pronto, esta tela atualiza
                  sozinha.
                </li>
              </ol>
              {linkTelegram ? (
                <div className="alerta">
                  <a
                    className="btn btn-primario"
                    href={linkTelegram.link}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    <span>Abrir o Telegram</span>
                  </a>
                  <p className="suave" style={{ marginTop: 8 }}>
                    Esperando você apertar Iniciar. O link vale por{" "}
                    {linkTelegram.validoPorMinutos} minutos.
                  </p>
                </div>
              ) : (
                <Botao
                  type="button"
                  variante="suave"
                  carregando={gerandoLink}
                  onClick={conectarTelegram}
                >
                  Conectar Telegram
                </Botao>
              )}
            </div>
          ))}
      </div>

      {u.tipo === "DOADOR" && (
        <form
          className="painel-caixa"
          id="verificar"
          onSubmit={confirmarEmail}
          noValidate
        >
          <h2>
            Confirmação do email{" "}
            {u.emailVerificado && <Selo cor="green">Confirmado</Selo>}
          </h2>
          {u.emailVerificado ? (
            <p className="suave">Tudo certo: seu email está confirmado.</p>
          ) : (
            <>
              <p className="suave">
                Enviamos um código de 6 números para <b>{u.email}</b>. Ele vale
                por 10 minutos. Sem ele não dá para registrar doações.
              </p>
              <Campo
                label="Código"
                inputMode="numeric"
                maxLength={6}
                autoComplete="one-time-code"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
                erro={erroCodigo}
              />
              <div className="linha-botoes">
                <Botao type="submit" carregando={verificando}>
                  Confirmar email
                </Botao>
                <Botao
                  type="button"
                  variante="suave"
                  carregando={reenviando}
                  onClick={reenviar}
                >
                  Enviar novo código
                </Botao>
              </div>
            </>
          )}
        </form>
      )}

      <form className="painel-caixa" onSubmit={trocarSenha} noValidate>
        <h2>Trocar senha</h2>
        <CampoSenha
          label="Senha atual"
          autoComplete="current-password"
          value={atual}
          onChange={(e) => setAtual(e.target.value)}
          erro={errosSenha.senhaAtual}
        />
        <CampoSenha
          label="Nova senha"
          autoComplete="new-password"
          mostrarMedidor
          value={nova}
          onChange={(e) => setNova(e.target.value)}
          erro={errosSenha.novaSenha}
        />
        {errosSenha.geral &&
          !errosSenha.senhaAtual &&
          !errosSenha.novaSenha && (
            <div className="alerta alerta-erro" role="alert">
              {errosSenha.geral}
            </div>
          )}
        <Botao type="submit" carregando={trocando}>
          Trocar senha
        </Botao>
      </form>

      <div className="painel-caixa">
        <h2>Sessão</h2>
        <Botao
          variante="suave"
          onClick={async () => {
            await sair();
            nav("/");
          }}
        >
          Sair da conta
        </Botao>
      </div>

      {u.tipo === "DOADOR" && (
        <div className="painel-caixa zona-perigo">
          <h2>Excluir minha conta</h2>
          <p className="suave">
            Seus dados pessoais são apagados. As doações já confirmadas ficam no
            histórico da casa, sem identificar você, e as pendentes viram “não
            recebida”.
          </p>
          <Botao
            variante="perigo"
            onClick={() => {
              setErroExc("");
              setSenhaExc("");
              setExcluir(true);
            }}
          >
            Excluir minha conta
          </Botao>
        </div>
      )}

      <Janela
        aberta={excluir}
        titulo="Excluir conta?"
        onFechar={() => setExcluir(false)}
      >
        <p>Essa ação não pode ser desfeita. Digite sua senha para confirmar.</p>
        <CampoSenha
          label="Senha"
          autoComplete="current-password"
          value={senhaExc}
          onChange={(e) => setSenhaExc(e.target.value)}
          erro={erroExc}
        />
        <div className="linha-botoes">
          <Botao variante="suave" onClick={() => setExcluir(false)}>
            Cancelar
          </Botao>
          <Botao
            variante="perigo"
            carregando={excluindo}
            onClick={excluirConta}
          >
            Sim, excluir
          </Botao>
        </div>
      </Janela>
    </div>
  );
}
