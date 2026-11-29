import {readResponse} from "./read-response";
import { useEffect, useState } from "react";
interface Profile {
  userId: string;
  name: string;
  notificationPreference?: string;
  supportAccess?: boolean;
  role?: string;
}
export function AccountPage({ copyId }: { copyId?: string }) {
  const copyHeaders: Record<string, string> = copyId
    ? { "X-UG-Copy": copyId }
    : {};
  const [profile, setProfile] = useState<Profile | null>(null),
    [message, setMessage] = useState("Consultando el perfil…"),
    [busy, setBusy] = useState(false),
    [accounts, setAccounts] = useState<{ name: string }[]>([]);
  async function refresh() {
    const response = await fetch("/api/me", { headers: copyHeaders }),
      data = await readResponse(response);
    if (response.ok) {
      setProfile(data);
      setMessage("Acceso privado permitido. Identidad recibida del servidor.");
    } else {
      setProfile(null);
      setMessage(data.error);
    }
  }
  useEffect(() => {
    fetch("/api/context")
      .then((response) => readResponse(response))
      .then((context) => {
        if (context.chapter >= 11)
          fetch("/api/lab/accounts", { headers: copyHeaders })
            .then((response) => readResponse(response))
            .then((data) => setAccounts(data.accounts ?? []))
            .catch(() => {});
      })
      .catch(() => {});
    refresh().catch(() =>
      setMessage(
        "La tienda no responde. Vuelve al diagnóstico del escritorio.",
      ),
    );
  }, []);
  return (
    <section className="account-page">
      <p className="eyebrow">CUENTA FICTICIA · COPIA AUTORIZADA</p>
      <h1>Mi cuenta</h1>
      <p role="status" className={profile ? "success" : message.includes("Consultando") ? undefined : "notice"}>{message}</p>
      {!!accounts.length && (
        <section className="panel">
          <h2>Cuentas autorizadas de esta copia</h2>
          <p>
            Ya has practicado el inicio de sesión. Puedes entrar con una cuenta
            ficticia sin volver a escribir su contraseña. Cada elección crea una
            sesión real nueva.
          </p>
          <div className="request-actions">
            {accounts.map((account) => (
              <button
                type="button"
                key={account.name}
                className="secondary"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const response = await fetch("/api/lab/access", {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json",
                        ...copyHeaders,
                      },
                      body: JSON.stringify({ name: account.name }),
                    });
                    const result = await readResponse(response);
                    if (!response.ok) throw new Error(result.error);
                    await refresh();
                  } catch (error) {
                    setMessage((error as Error).message);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Entrar como {account.name}
              </button>
            ))}
          </div>
        </section>
      )}
      {profile ? (
        <div className="panel" data-profile={profile.userId}>
          <h2>Identidad de la sesión</h2>
          <dl>
            <dt>Nombre recibido</dt>
            <dd data-account-name>{profile.name}</dd>
            <dt>Identificador recibido</dt>
            <dd data-user-id>{profile.userId}</dd>
          </dl>
          {profile.notificationPreference !== undefined && (
            <dl>
              <dt>Preferencia editable</dt>
              <dd>{profile.notificationPreference}</dd>
              {profile.supportAccess !== undefined && (
                <>
                  <dt>Acceso a soporte</dt>
                  <dd data-support-access>
                    {profile.supportAccess ? "Sí" : "No"}
                  </dd>
                </>
              )}
            </dl>
          )}
          <button
            className="secondary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const r = await fetch("/api/logout", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    ...copyHeaders,
                  },
                  body: "{}",
                });
                if (!r.ok) throw new Error("No se ha podido cerrar la sesión.");
                setProfile(null);
                setMessage(
                  "Sesión cerrada. Vuelve a consultar el perfil para contrastar el acceso.",
                );
              } catch (e) {
                setMessage((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            Cerrar sesión
          </button>
        </div>
      ) : (
        <form
          className="panel login-form"
          autoComplete="off"
          onSubmit={async (e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            setBusy(true);
            try {
              const response = await fetch("/api/login", {
                method: "POST",
                headers: { "Content-Type": "application/json", ...copyHeaders },
                body: JSON.stringify({
                  username: d.get("username"),
                  password: d.get("password"),
                }),
              });
              const result = await readResponse(response);
              if (!response.ok) throw new Error(result.error);
              await refresh();
            } catch (error) {
              setMessage((error as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <h2>Entrar en la copia de pruebas</h2>
          <p>
            Usa solo las credenciales ficticias entregadas en tu expediente. No
            introduzcas contraseñas personales.
          </p>
          <label>
            Usuario de laboratorio
            <input name="username" required autoComplete="off" maxLength={80} />
          </label>
          <label>
            Contraseña de laboratorio
            <input
              name="password"
              type="password"
              required
              autoComplete="off"
              maxLength={100}
            />
          </label>
          <button disabled={busy}>Iniciar sesión</button>
        </form>
      )}
      <div className="evidence-actions-row">
        <button
          className="secondary"
          disabled={busy}
          onClick={() => {
            refresh().catch(() =>
              setMessage("No se ha podido consultar el perfil."),
            );
          }}
        >
          Volver a consultar mi perfil
        </button>
        <small className="muted">
          Úsalo antes de entrar o justo tras cerrar sesión para ver si el servidor te acepta (200) o rechaza (401).
        </small>
      </div>
    </section>
  );
}
