import { useEffect, useState } from "react";
import laraPortrait from "./assets/lara-retrato.webp";
import samPortrait from "./assets/sam-retrato.webp";
interface Step {
  text: string;
  how?: string;
}
/** Recordatorio de la misión dentro de la tienda: qué hacer en esta pestaña y cómo volver. */
export function StoreCoach({
  context,
  currentId,
  productName,
  hasError,
}: {
  context: any;
  currentId?: string;
  productName?: string;
  hasError?: boolean;
}) {
  const coach = context.coach as
    | { mission: string; concept: string; steps: Step[] }
    | undefined;
  const key = "ug-store-coach/" + context.copyId;
  const [open, setOpen] = useState(
    () => sessionStorage.getItem(key + "/open") === "yes",
  );
  const [checked, setChecked] = useState<number[]>(() => {
    try {
      return JSON.parse(sessionStorage.getItem(key) ?? "[]");
    } catch {
      return [];
    }
  });
  useEffect(()=>{
    const receive=(event:MessageEvent)=>{const d=event.data;if(event.origin!==context.classroomOrigin || event.source!==window.opener || d?.channel!=='ug-coach/1' || d.kind!=='state' || d.copyId!==context.copyId || !Array.isArray(d.steps))return;
      const next=(coach?.steps??[]).flatMap((step,index)=>d.steps.includes(step.text)?[index]:[]);sessionStorage.setItem(key,JSON.stringify(next));setChecked(next);
    };
    window.addEventListener('message',receive);window.opener?.postMessage({channel:'ug-coach/1',kind:'hello',copyId:context.copyId},context.classroomOrigin);return()=>window.removeEventListener('message',receive);
  },[context.classroomOrigin,context.copyId,coach,key]);
  const [how, setHow] = useState<number | null>(null);
  const back = (
    <a
      className="button back-to-case"
      href={
        context.classroomOrigin +
        (context.chapter ? `/expediente/${context.chapter}` : "")
      }
      target={context.classroomTarget}
      referrerPolicy="no-referrer"
    >
      {context.chapter === 1
        ? "← Volver con Lara y Sam"
        : context.chapter && context.chapter <= 5
          ? "← Volver al Caso 1 con el equipo"
          : "← Volver con el equipo"}
    </a>
  );
  if (!coach?.steps?.length)
    return (
      <div
        className="store-objective"
        role="region"
        aria-label="Objetivo y vuelta al escritorio"
      >
        <p>
          <strong>Tu objetivo:</strong>{" "}
          {context.objective ??
            "Abre una copia desde el barrio o el expediente para investigar."}
        </p>
        {back}
      </div>
    );
  const pending = coach.steps.findIndex((_, index) => !checked.includes(index));
  const chapter = Number(context.chapter ?? 0);
  const idLabel = currentId ?? "1";
  const foundPear = productName === "Pera del huerto";
  return (
    <div
      className="store-coach"
      role="region"
      aria-label="Objetivo y vuelta al escritorio"
    >
      <div className="store-coach-head">
        <span className="coach-avatar has-portrait" aria-hidden="true">
          <img src={laraPortrait} alt="" width={44} height={44} />
        </span>
        <p>
          <strong>Lara (en la otra pestaña):</strong> {coach.mission}
        </p>
        <button
          type="button"
          className="text-button"
          aria-expanded={open}
          onClick={() => {
            sessionStorage.setItem(key + "/open", open ? "no" : "yes");
            setOpen(!open);
          }}
        >
          {open ? "Ocultar pasos" : "Ver pasos"}
        </button>
        {back}
      </div>
      {chapter === 1 && (
        <div className="store-inline-helper">
          <div className="store-sam-note">
            <img
              className="scene-face"
              src={samPortrait}
              alt=""
              width={32}
              height={32}
            />
            <p>
              <strong>Sam:</strong>{" "}
              {foundPear
                ? "¡Esa es! Pera del huerto. Ya puedes volver a la otra pestaña con Lara y conmigo."
                : hasError
                  ? `El ?id=${idLabel} no corresponde a ninguna ficha del catálogo. Cambia el número de arriba.`
                  : `Yo esperaba Pera del huerto, pero ?id=${idLabel} ha abierto «${productName ?? "otra ficha"}».`}
            </p>
          </div>
          <div className="store-url-anatomy" aria-label="Partes de la dirección actual">
            <span className="url-part">
              <code>{location.host}</code>
              <small>la tienda</small>
            </span>
            <span className="url-part">
              <code>/producto</code>
              <small>tipo de página</small>
            </span>
            <span className="url-part url-part-param">
              <code>?id={idLabel}</code>
              <small>número de ficha</small>
            </span>
          </div>
        </div>
      )}
      {chapter >= 2 && chapter <= 5 && foundPear && (
        <div className="store-inline-helper">
          <div className="store-sam-note">
            <img
              className="scene-face"
              src={samPortrait}
              alt=""
              width={32}
              height={32}
            />
            <p>
              <strong>En la tienda:</strong> tienes abierta{" "}
              <em>Pera del huerto</em> (2,40 € en pantalla).
              {chapter === 5
                ? " Cuando quieras probar el arreglo o entregar tu parte, vuelve al Caso 1."
                : " Ya puedes mirar los datos o volver con el equipo en la otra pestaña."}
            </p>
          </div>
        </div>
      )}
      {chapter === 2 && (
        <div className="store-inline-helper store-inline-row">
          <p className="muted">
            <strong>Cómo leer la pestaña Red:</strong> abre{" "}
            <em>Mirar por dentro → Red</em> arriba (o <code>F12 → Red</code>) y
            busca la fila <code>GET /api/products?id=2</code>.
          </p>
          <button
            type="button"
            className="secondary"
            onClick={() => location.reload()}
          >
            Recargar ficha para verla en Red
          </button>
        </div>
      )}
      {chapter === 3 && (
        <div className="store-inline-helper">
          <p className="muted">
            <strong>Pista de lectura en Red:</strong> en{" "}
            <em>Mirar por dentro → Red</em> (o <code>F12</code>), pulsa en{" "}
            <code>/api/products?id=2</code> y compara <code>"priceCents"</code>{" "}
            con el precio grande de la ficha.
          </p>
        </div>
      )}
      {chapter === 4 && (
        <div className="store-inline-helper store-inline-row">
          <p className="muted">
            <strong>Edición local:</strong> cambia el nombre en{" "}
            <em>Mirar por dentro → Pantalla vs Servidor</em> (o botón derecho →{" "}
            <em>Inspeccionar</em>) y recarga después para comprobar si vuelve el
            original.
          </p>
          <button
            type="button"
            className="secondary"
            onClick={() => location.reload()}
          >
            Recargar ficha
          </button>
        </div>
      )}
      {chapter === 6 && (
        <div className="store-inline-helper">
          <p className="muted">
            {location.pathname === "/campanas/verano-sin-colas"
              ? "Esta página ha cargado un archivo JavaScript público. Abre «Mirar por dentro → Red» arriba (o F12 → Red) y pulsa en el archivo .js para ver su contenido y copiar su dirección."
              : "Para encontrar el rastro antiguo de verano, mira la parte inferior de la ficha de Pera del huerto (o abre la campaña enlazada)."}
          </p>
        </div>
      )}
      {chapter === 7 && (
        <div className="store-inline-helper">
          <p className="muted">
            En la pestaña anterior tienes el botón{" "}
            <strong>Recuperar credenciales ficticias</strong>. Pruébalas aquí en
            «Mi cuenta» para confirmar si esa cuenta antigua sigue entrando.
          </p>
        </div>
      )}
      {chapter === 8 && (
        <div className="store-inline-helper">
          <p className="muted">
            <strong>Dónde mirar la sesión:</strong> al entrar aquí sin sesión
            verás el rechazo inicial (<code>401</code>). Tras iniciar sesión, abre{" "}
            <strong>Mirar por dentro → Sesión y cookies</strong> arriba (o{" "}
            <em>Aplicación / Almacenamiento → Cookies</em>) y distingue la llave
            del laboratorio de la cookie de sesión de cliente.
          </p>
        </div>
      )}
      {chapter === 9 && (
        <div className="store-inline-helper">
          <p className="muted">
            Inicia sesión en «Mi cuenta», pulsa <strong>Cerrar sesión</strong> y
            después <strong>Volver a consultar mi perfil</strong> para demostrar
            que el servidor deja de reconocerte (<code>401</code>).
          </p>
        </div>
      )}
      {chapter === 10 && (
        <div className="store-inline-helper">
          <p className="muted">
            {location.pathname.startsWith("/pedido")
              ? "Fíjate arriba en la barra: puedes probar a cambiar /pedido?id=203 por /pedido?id=204 sin cambiar de sesión, y ver la ruta real de datos (/api/orders…) en «Mirar por dentro → Red»."
              : "Entra como Alba en «Mi cuenta», abre «Mis pedidos» (203) y prueba luego /pedido?id=204 en la barra de dirección; por último contrasta con la sesión de Bruno."}
          </p>
        </div>
      )}
      {!open && pending>=0 && !(chapter === 1 && foundPear) && <p className="store-next"><strong>Ahora mismo:</strong> {coach.steps[pending].text}</p>}
      {!open && (pending<0 || (chapter === 1 && foundPear)) && <p className="store-next store-next-done"><strong>¡Listo en la tienda!</strong> Vuelve con Lara y el equipo para continuar.</p>}
      {open && (
        <ol className="coach-steps">
          {coach.steps.map((step, index) => (
            <li
              key={index}
              className={
                (checked.includes(index) ? "done " : "") +
                (index === pending ? "current" : "")
              }
            >
              <label className="coach-check">
                <input
                  type="checkbox"
                  aria-label={"Marcar el paso " + (index + 1) + " como hecho"}
                  checked={checked.includes(index)}
                  onChange={() => {
                    const next = checked.includes(index)
                      ? checked.filter((item) => item !== index)
                      : [...checked, index];
                    sessionStorage.setItem(key, JSON.stringify(next));
                    setChecked(next);
                    window.opener?.postMessage({channel:"ug-coach/1",kind:"step",copyId:context.copyId,text:step.text,done:next.includes(index)},context.classroomOrigin);
                  }}
                />
                <span>{step.text}</span>
              </label>
              {step.how && (
                <>
                  <button
                    type="button"
                    className="text-button how-button"
                    aria-expanded={how === index}
                    onClick={() => setHow(how === index ? null : index)}
                  >
                    {how === index ? "Ocultar" : "¿Cómo se hace?"}
                  </button>
                  {how === index && <p className="how">{step.how}</p>}
                </>
              )}
            </li>
          ))}
          <li className="coach-return">
            Cuando lo tengas, vuelve al expediente y apunta lo que has visto.
            Esta pestaña puede quedarse abierta.
          </li>
        </ol>
      )}
    </div>
  );
}
