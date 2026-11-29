import { createHash, randomBytes } from "node:crypto";
import { demoHandler } from "../../shared/act-four.ts";
import { storeOrigin } from "../../shared/runtime.ts";
import type { Run } from "./db.ts";
const js = (s: string) =>
  JSON.stringify(s)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026");
export function messageSource(corrected: boolean) {
  return `// Fragmento público que se ejecuta en el marco de práctica.\nconst entrada = new URLSearchParams(location.search).get('mensaje') || '';\n// URLSearchParams decodifica el valor del parámetro.\nconst destino = document.getElementById('mensaje');\ndestino.${corrected ? "textContent" : "innerHTML"} = entrada;`;
}
export function practiceFrame(
  run: Run,
  mode: "description" | "message" | "review",
  value: string,
) {
  const nonce = randomBytes(18).toString("base64"),
    hash = createHash("sha256")
      .update(demoHandler(run.demo_nonce))
      .digest("base64");
  const source =
    mode === "message"
      ? messageSource(!!run.message_text)
      : mode === "description"
        ? `const entrada = ${js(value)};document.getElementById('literal').textContent = entrada;document.getElementById('mensaje').${run.description_text ? "textContent" : "innerHTML"} = entrada;`
        : `const entrada = ${js(value)};document.getElementById('mensaje').${run.review_text ? "textContent" : "innerHTML"} = entrada;`;
  const script = `const marca=document.getElementById('marca');\nfunction informar(){document.getElementById('resultado').textContent=marca.dataset.demo?'Marca local ejecutada: '+marca.dataset.demo:'Sin marca de ejecución';parent.postMessage({kind:'ug-frame',copy:${js(run.id)},mode:${js(mode)},mark:marca.dataset.demo||'',formatted:!!document.querySelector('#mensaje strong')},'*');}\nwindow.addEventListener('message',e=>{if(e.source===parent&&e.data==='ug-observe')informar();});\nnew MutationObserver(informar).observe(marca,{attributes:true,attributeFilter:['data-demo']});\n${source}\ninformar();document.documentElement.dataset.ready='yes';`;
  const origins = [storeOrigin, process.env.UG_EVALUATOR_STORE_ORIGIN]
    .filter(Boolean)
    .map((v) => new URL(v!).origin + "/demo/imagen-inexistente")
    .join(" ");
  return {
    csp: `default-src 'none'; script-src 'nonce-${nonce}' 'unsafe-hashes' 'sha256-${hash}'; img-src ${origins}; style-src 'nonce-${nonce}'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'; sandbox allow-scripts`,
    html: `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Marco aislado de práctica</title><style nonce="${nonce}">body{font:18px/1.6 Arial,sans-serif;color:#29392c;background:#fffdf7;padding:20px;margin:0}h2{font-size:18px}section{border:1px solid #dcded0;padding:16px;margin-bottom:16px;overflow-wrap:anywhere}#mensaje,#literal{white-space:pre-wrap}img{display:none}</style><main aria-label="Contenido del marco de práctica">${mode === "description" ? '<h2>Representación A</h2><section id="literal"></section><h2>Representación B</h2>' : "<h2>Contenido recibido</h2>"}<section id="mensaje"></section><div id="marca" data-demo=""></div><p id="resultado" role="status">Sin marca de ejecución</p></main><script nonce="${nonce}">${script}</script></html>`,
  };
}
