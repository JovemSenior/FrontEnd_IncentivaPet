import { lazy } from "react";
import { Route, Routes } from "react-router-dom";
import { Protegida } from "./components/Auth";
import { Layout } from "./components/Layout";

const Home = lazy(() => import("./pages/Home"));
const Entrar = lazy(() => import("./pages/Entrar"));
const Cadastro = lazy(() => import("./pages/Cadastro"));
const EsqueciSenha = lazy(() => import("./pages/EsqueciSenha"));
const RedefinirSenha = lazy(() => import("./pages/RedefinirSenha"));
const Privacidade = lazy(() => import("./pages/Privacidade"));
const Estante = lazy(() => import("./pages/Estante"));
const Doar = lazy(() => import("./pages/Doar"));
const MinhasDoacoes = lazy(() => import("./pages/MinhasDoacoes"));
const Conta = lazy(() => import("./pages/Conta"));
const Painel = lazy(() => import("./pages/Painel"));
const GerenciarEstante = lazy(() => import("./pages/GerenciarEstante"));
const GerenciarAnimais = lazy(() => import("./pages/GerenciarAnimais"));
const GerenciarPublicacoes = lazy(() => import("./pages/GerenciarPublicacoes"));
const PerfilCasa = lazy(() => import("./pages/PerfilCasa"));
const DoacaoExterna = lazy(() => import("./pages/DoacaoExterna"));
const CasaPerfil = lazy(() => import("./pages/CasaPerfil"));
const Doadores = lazy(() => import("./pages/Doadores"));
const Avisos = lazy(() => import("./pages/Avisos"));

export default function App() {
  const doador = (e: JSX.Element) => <Protegida perfil="DOADOR">{e}</Protegida>;
  const resp = (e: JSX.Element) => (
    <Protegida perfil="RESPONSAVEL">{e}</Protegida>
  );
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="entrar" element={<Entrar />} />
        <Route path="cadastro" element={<Cadastro />} />
        <Route path="esqueci-senha" element={<EsqueciSenha />} />
        <Route path="redefinir-senha" element={<RedefinirSenha />} />
        <Route path="privacidade" element={<Privacidade />} />
        <Route path="sem-permissao" element={<Avisos tipo="403" />} />

        <Route
          path="estante"
          element={
            <Protegida>
              <Estante />
            </Protegida>
          }
        />
        <Route
          path="conta"
          element={
            <Protegida>
              <Conta />
            </Protegida>
          }
        />
        <Route path="casa" element={doador(<CasaPerfil />)} />
        <Route path="doar" element={doador(<Doar />)} />
        <Route path="minhas-doacoes" element={doador(<MinhasDoacoes />)} />

        <Route path="painel" element={resp(<Painel />)} />
        <Route path="painel/animais" element={resp(<GerenciarAnimais />)} />
        <Route path="painel/doadores" element={resp(<Doadores />)} />
        <Route
          path="painel/publicacoes"
          element={resp(<GerenciarPublicacoes />)}
        />
        <Route path="painel/estante" element={resp(<GerenciarEstante />)} />
        <Route path="painel/casa" element={resp(<PerfilCasa />)} />
        <Route path="painel/externa" element={resp(<DoacaoExterna />)} />

        <Route path="*" element={<Avisos tipo="404" />} />
      </Route>
    </Routes>
  );
}
