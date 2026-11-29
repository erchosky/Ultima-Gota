function escape(value: string) {
  return value.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!,
  );
}
export function recoveryPage(title: string, message: string, origin: string) {
  return `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)} · Última Gota</title><link rel="stylesheet" href="/recovery.css"><body><main><p>ÚLTIMA GOTA · LABORATORIO LOCAL</p><h1>${escape(title)}</h1><p>${escape(message)}</p><p><a href="${escape(origin)}">Volver al escritorio →</a></p></main></body></html>`;
}
