import {AccountRecovery} from "./AccountRecovery";
import { Participation } from "./Participation";
import { useRef, useState } from "react";
import type { StateView } from "../../../shared/types";
export function Recovery({
  state,
  busy,
  onAction,
}: {
  state: StateView;
  busy: boolean;
  onAction: (path: string, body: unknown) => Promise<any>;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    [confirmation, setConfirmation] = useState(""),
    [importError, setImportError] = useState("");
  return (
    <>
      <div className="eyebrow">ARCHIVO DEL APRENDIZ</div>
      <h1>Guardar y recuperar</h1>
      <p className="lead">
        El progreso se guarda en el servidor local. Este navegador usa una
        cookie para encontrar tu campaña. Puedes recuperar el acceso con un
        código de recuperación o importar una copia de seguridad.
      </p>
      {state.campaign.restoreMessage&&<p className="notice" role="status">{state.campaign.restoreMessage}</p>}
      <AccountRecovery available={!!state.recoveryAvailable} busy={busy} onAction={onAction}/>
      <Participation onAction={onAction} />
      <div className="two-columns">
        <section className="panel">
          <h2>Una copia que te llevas</h2>
          <p>
            Exporta esta campaña con su progreso y sus notas. Importar añade una
            copia archivada y conserva tu campaña activa.
          </p>
          <a className="button" href="/api/export" download>
            Descargar copia de seguridad
          </a>
          <label className="file-label">
            Cargar copia de seguridad
            <input
              type="file"
              accept="application/json,.json"
              disabled={busy}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  if (file.size > 64_000_000)
                    throw new Error("La exportación supera 64 MB.");
                  const data = JSON.parse(await file.text());
                  setImportError("");
                  await onAction("/api/campaigns/import", data);
                } catch (error) {
                  setImportError(
                    error instanceof Error
                      ? error.message
                      : "Archivo no válido.",
                  );
                }
                e.target.value = "";
              }}
            />
          </label>
          {importError && <p role="alert">{importError}</p>}
        </section>
        <section className="panel">
          <h2>Empezar otra historia</h2>
          <p>
            Empieza desde el primer expediente. Esta campaña se conserva en el
            archivo para que puedas recuperarla.
          </p>
          <button
            className="secondary"
            disabled={busy}
            onClick={() => {
              void onAction("/api/campaigns/new", {
                alias: state.campaign.alias,
              });
            }}
          >
            Crear una campaña nueva
          </button>
        </section>
      </div>
      <section className="panel">
        <h2>Archivo recuperable</h2>
        <p>
          Recuperar crea una copia nueva y conserva los resultados anteriores
          como datos históricos. No concede logros nuevos.
        </p>
        {state.archives.length === 0 ? (
          <p className="muted">Aún no hay campañas archivadas.</p>
        ) : (
          <ul className="archive-list">
            {state.archives.map((c) => (
              <li key={c.id}>
                <div>
                  <strong>{c.alias}</strong>
                  <small>
                    Guardada el{" "}
                    {new Date(c.createdAt).toLocaleDateString("es-ES")}
                  </small>
                </div>
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={() => {
                    void onAction("/api/campaigns/restore", { id: c.id });
                  }}
                >
                  Recuperar copia
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      {!!state.snapshots?.length&&<section className="panel"><h2>Copias automáticas</h2><p>Se guarda una copia de logros, notas y curiosidades de las seis temporadas al terminar cada acto de T1 y antes de cambios de campaña. Se conservan las veinte últimas de tu perfil. Recuperarlas conserva las pruebas como historial; no acredita una prueba nueva.</p><ul className="archive-list">{state.snapshots.map(copy=><li key={copy.id}><div><strong>{copy.alias}</strong><small>{new Date(copy.createdAt).toLocaleString('es-ES')} · {copy.completed} expedientes · {copy.notes} notas</small></div><button className="secondary" disabled={busy} onClick={()=>void onAction('/api/campaigns/snapshot/restore',{id:copy.id})}>Recuperar copia automática</button></li>)}</ul></section>}
      <section className="panel reset-panel">
        <h2>Restablecer esta campaña</h2>
        <p>
          Reinicia el avance y las notas de la campaña activa. Antes se conserva
          una copia recuperable. Puedes descargar una copia antes de continuar.
        </p>
        <button
          className="secondary"
          onClick={() => dialog.current?.showModal()}
        >
          Revisar restablecimiento
        </button>
      </section>
      <dialog ref={dialog} aria-labelledby="reset-title">
        <h2 id="reset-title">Restablecer el avance activo</h2>
        <p>
          Se reinician capítulos, notas y habilidades de esta campaña. Se
          conserva una copia en el archivo.
        </p>
        <p>
          <a href="/api/export" download>
            Exportar antes de continuar
          </a>
        </p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const result = await onAction("/api/campaigns/reset", {
              confirm: confirmation,
            });
            if (result) {
              setConfirmation("");
              dialog.current?.close();
            }
          }}
        >
          <label>
            Escribe RESTABLECER
            <input
              autoFocus
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
            />
          </label>
          <div className="dialog-actions">
            <button
              type="button"
              className="secondary"
              onClick={() => dialog.current?.close()}
            >
              Cancelar
            </button>
            <button disabled={busy || confirmation !== "RESTABLECER"}>
              Restablecer con copia
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
