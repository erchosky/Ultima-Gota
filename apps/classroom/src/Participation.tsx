import { useEffect, useState } from "react";
import { api } from "./api";
export function Participation({
  onAction,
}: {
  onAction: (path: string, body: unknown) => Promise<any>;
}) {
  const [data, setData] = useState<{
      enabled: boolean;
      events: number;
      groups: { id: string; name: string }[];
    } | null>(null),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function load() {
    setData(await api("/api/study"));
  }
  useEffect(() => {
    let live = true;
    api<any>("/api/study")
      .then((value) => {
        if (live) setData(value);
      })
      .catch((e) => {
        if (live) setMessage(e.message);
      });
    return () => {
      live = false;
    };
  }, []);
  async function action(path: string, body: unknown) {
    setBusy(true);
    try {
      const result = await onAction(path, body);
      if (!result) return;
      setMessage("");
      await load();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "No se pudo guardar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <h2>Prueba con alumnos y grupos</h2>
      <p>
        Puedes guardar un registro local de intentos, pistas, tiempos de
        respuesta y avisos de atasco. No registra lo que escribes en los
        formularios ni contraseñas. Los tiempos entre acciones no miden por sí
        solos cuánto has trabajado.
      </p>
      {data && (
        <>
          <p>
            {data.enabled ? "Registro activado" : "Registro detenido"} ·{" "}
            {data.events} acciones conservadas, hasta 5000 por perfil de
            navegador.
          </p>
          <button
            className="secondary"
            disabled={busy}
            onClick={() =>
              void action("/api/study/settings", { enabled: !data.enabled })
            }
          >
            {data.enabled ? "Detener registro local" : "Activar registro local"}
          </button>{" "}
          <a href="/api/study/export" download>
            Descargar mi registro y comentarios
          </a>
          <details>
            <summary>Borrar las acciones registradas</summary>
            <p>Conservas tu campaña y las valoraciones del profesor.</p>
            <button
              className="secondary"
              disabled={busy}
              onClick={() => void action("/api/study/clear", {})}
            >
              Borrar registro local
            </button>
          </details>
          <h3>Compartir con mi profesor</h3>
          <p>
            Al unirte compartes alias, avance, pistas, registro y explicaciones
            de tus evidencias con el profesor de ese grupo. Se activa el
            registro local; puedes detenerlo después. Usa perfiles de navegador
            distintos para cada persona en este equipo.
          </p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const f = new FormData(event.currentTarget);
              void action("/api/groups/join", {
                code: f.get("code"),
                consent: f.get("consent") === "yes",
              });
            }}
          >
            <label>
              Código de grupo
              <input name="code" required autoComplete="off" maxLength={80} />
            </label>
            <label className="radio">
              <input type="checkbox" name="consent" value="yes" required />
              Quiero compartir mi progreso y mis explicaciones con este
              profesor.
            </label>
            <button disabled={busy}>Unirme al grupo</button>
          </form>
          <ul>
            {data.groups.map((group) => (
              <li key={group.id}>
                {group.name}{" "}
                <button
                  className="text-button"
                  disabled={busy}
                  onClick={() =>
                    void action(`/api/groups/${group.id}/leave`, {})
                  }
                >
                  Dejar de compartir
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
