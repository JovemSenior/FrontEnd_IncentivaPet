import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";

type Tipo = "ok" | "erro" | "info";
interface T {
  id: number;
  tipo: Tipo;
  msg: string;
}
const Ctx = createContext<(msg: string, tipo?: Tipo) => void>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [lista, setLista] = useState<T[]>([]);
  const push = useCallback((msg: string, tipo: Tipo = "info") => {
    const id = Date.now() + Math.random();
    setLista((l) => [...l.slice(-3), { id, tipo, msg }]);
    setTimeout(() => setLista((l) => l.filter((t) => t.id !== id)), 5200);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      {/* aria-live: leitores de tela anunciam as mensagens */}
      <div className="toasts" role="status" aria-live="polite">
        {lista.map((t) => (
          <div key={t.id} className={`toast toast-${t.tipo}`}>
            {t.msg}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
