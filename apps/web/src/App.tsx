import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "./lib/api";

type LoginResponse = {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    role: string;
    companyId: string;
  };
};

type Account = {
  id: string;
  code: string;
  name: string;
  type: string;
  level: number;
  allowsEntries: boolean;
};

type Period = {
  id: string;
  name: string;
  status: string;
  startDate: string;
  endDate: string;
};

type JournalEntry = {
  id: string;
  date: string;
  reference: string;
  description: string;
  status: string;
  lines: Array<{ id: string; debit: string; credit: string; accountId: string }>;
};

export default function App() {
  const [email, setEmail] = useState("admin@empresa.com");
  const [password, setPassword] = useState("Cambiar123*");
  const [token, setToken] = useState<string | null>(null);
  const [userName, setUserName] = useState<string>("");
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const totalDebits = useMemo(() => {
    return entries.reduce((sum, entry) => sum + entry.lines.reduce((lineSum, line) => lineSum + Number(line.debit), 0), 0);
  }, [entries]);

  const totalCredits = useMemo(() => {
    return entries.reduce((sum, entry) => sum + entry.lines.reduce((lineSum, line) => lineSum + Number(line.credit), 0), 0);
  }, [entries]);

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const result = await apiFetch<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });
      setToken(result.accessToken);
      setUserName(result.user.fullName);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesión");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    async function loadData() {
      if (!token) return;
      try {
        const [accountsData, periodsData, entriesData] = await Promise.all([
          apiFetch<Account[]>("/accounting/chart-of-accounts", {}, token),
          apiFetch<Period[]>("/accounting/periods", {}, token),
          apiFetch<JournalEntry[]>("/accounting/journal-entries", {}, token)
        ]);
        setAccounts(accountsData);
        setPeriods(periodsData);
        setEntries(entriesData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudieron cargar los datos");
      }
    }
    loadData();
  }, [token]);

  if (!token) {
    return (
      <div className="auth-shell">
        <form className="card auth-card" onSubmit={handleLogin}>
          <h1>Sistema para Empresa</h1>
          <p>Base contable profesional - fase 1</p>
          <label>
            Correo
            <input value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label>
            Contraseña
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          {error ? <div className="error">{error}</div> : null}
          <button disabled={loading}>{loading ? "Entrando..." : "Iniciar sesión"}</button>
        </form>
      </div>
    );
  }

  return (
    <div className="layout">
      <aside className="sidebar card">
        <h2>{userName}</h2>
        <p>Administrador</p>
        <nav>
          <a>Dashboard</a>
          <a>Catálogo de cuentas</a>
          <a>Períodos</a>
          <a>Partidas</a>
          <a>Auditoría</a>
        </nav>
      </aside>
      <main className="content">
        <section className="hero card">
          <div>
            <h1>Panel contable</h1>
            <p>Base lista para continuar con CxC, CxP, bancos e inventario.</p>
          </div>
          <button onClick={() => setToken(null)}>Cerrar sesión</button>
        </section>

        {error ? <div className="error">{error}</div> : null}

        <section className="grid">
          <article className="card stat">
            <span>Cuentas contables</span>
            <strong>{accounts.length}</strong>
          </article>
          <article className="card stat">
            <span>Períodos</span>
            <strong>{periods.length}</strong>
          </article>
          <article className="card stat">
            <span>Total débitos</span>
            <strong>{totalDebits.toFixed(2)}</strong>
          </article>
          <article className="card stat">
            <span>Total créditos</span>
            <strong>{totalCredits.toFixed(2)}</strong>
          </article>
        </section>

        <section className="grid two">
          <article className="card table-card">
            <h3>Catálogo de cuentas</h3>
            <table>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Nombre</th>
                  <th>Tipo</th>
                </tr>
              </thead>
              <tbody>
                {accounts.map((account) => (
                  <tr key={account.id}>
                    <td>{account.code}</td>
                    <td>{account.name}</td>
                    <td>{account.type}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </article>

          <article className="card table-card">
            <h3>Períodos contables</h3>
            <table>
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {periods.map((period) => (
                  <tr key={period.id}>
                    <td>{period.name}</td>
                    <td>{period.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </article>
        </section>

        <section className="card table-card">
          <h3>Partidas registradas</h3>
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Referencia</th>
                <th>Descripción</th>
                <th>Estado</th>
                <th>Líneas</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td>{new Date(entry.date).toLocaleDateString()}</td>
                  <td>{entry.reference}</td>
                  <td>{entry.description}</td>
                  <td>{entry.status}</td>
                  <td>{entry.lines.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
}
