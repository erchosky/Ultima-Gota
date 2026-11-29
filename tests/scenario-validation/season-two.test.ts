import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { startLab, makeClient } from "../support/lab.ts";
import { buildMachine, run, prompt, completions } from "../../services/terminal/shell.ts";
import { worldFor, LEVELS } from "../../services/terminal/worlds.ts";

const KEY = "UG-a1b2-c3d4-e5f6";
const HOME = "/home/aprendiz";
const act = JSON.parse(readFileSync("content/es/season-2/act-1.json", "utf8"));
const machine = (level: number, seed = "semilla") => buildMachine(worldFor(level, KEY, seed));
const out = (level: number, line: string, cwd = HOME) => run(machine(level), cwd, line).output;

/** Recorrido previsto de cada nivel, con las órdenes que enseña ese nivel. */
const solutions: Record<number, (m: ReturnType<typeof machine>) => string> = {
  1: (m) => run(m, HOME, "cat bienvenida.txt").output,
  2: (m) => {
    const a = run(m, HOME, "cd documentos"),
      b = run(m, a.cwd, "cd proveedores/fruta");
    assert.equal(b.cwd, HOME + "/documentos/proveedores/fruta");
    return run(m, b.cwd, "cat precios-otono.txt").output;
  },
  3: (m) => {
    assert.doesNotMatch(run(m, HOME, "ls soporte").output, /nota-noche/);
    assert.match(run(m, HOME, "ls -a soporte").output, /\.nota-noche/);
    return run(m, HOME, "cat soporte/.nota-noche").output;
  },
  4: (m) => run(m, HOME, "grep pedido=311 /srv/tienda/registros/pedidos.log").output,
  5: (m) => {
    const found = run(m, HOME, 'find /srv/tienda -name "catalogo-septiembre*"').output.trim();
    assert.equal(found.split("\n").length, 1);
    return run(m, HOME, "cat " + found).output;
  },
  6: (m) => {
    assert.match(run(m, HOME, "cat /srv/tienda/privado/nominas.txt").output, /permiso denegado/);
    assert.match(run(m, HOME, "cat /srv/tienda/privado/plan-ampliacion.txt").output, /permiso denegado/, "lectura para su grupo, y aprendiz no está en gerencia");
    assert.match(run(m, HOME, "cat /srv/tienda/privado/turnos-almacen.txt").output, /Turnos del almacén/, "lectura por grupo: aprendiz sí está en tienda");
    assert.match(run(m, HOME, "id").output, /grupos=1001\(aprendiz\),2000\(tienda\)/);
    assert.match(run(m, HOME, "ls -l /srv/tienda/privado").output, /-rw-r--r-- 1 nico +gerencia +\d+ .* claves-proveedores\.txt/);
    return run(m, HOME, "cat /srv/tienda/privado/claves-proveedores.txt").output;
  },
  7: (m) => {
    const table = run(m, HOME, 'cut -d " " -f 5 /srv/tienda/registros/accesos-fallidos.log | sort | uniq -c | sort -n').output.trim().split("\n");
    assert.equal(table.length, 9);
    const [count, origin] = table.at(-1)!.trim().split(/\s+/);
    assert.equal(count, "46");
    return run(m, HOME, `cat /srv/tienda/registros/origenes/${origin.replace("origen=", "")}.txt`).output;
  },
  8: (m) => run(m, HOME, "grep token= /srv/tienda/config/mercurio.conf | cut -d = -f 2- | base64 -d").output,
};

test("Cada nivel del acto expone los datos del encargo mediante las órdenes que enseña", () => {
  assert.equal(act.levels.length, 8);
  assert.ok(LEVELS >= 8);
  for (let n = 1; n <= act.levels.length; n++) {
    const m = machine(n);
    assert.match(solutions[n](m), ({1:/explorar y leer/,2:/Pera +0,\d+/,3:/impresora de etiquetas se queda sin/,4:/pedido=311.*cobro-repetido/,5:/Manzana fresca/,6:/DEMO-ribera-2026/,7:/lector de códigos/,8:new RegExp(KEY)} as Record<number,RegExp>)[n], "nivel " + n);
    assert.doesNotMatch(run(m, HOME, "ls").output + run(m, HOME, "cat LEEME.txt").output, new RegExp(KEY), "la clave del nivel " + n + " no está a la vista");
  }
});

test("Las pistas finales escritas en el contenido funcionan tal cual en la terminal", () => {
  for (const level of act.levels) {
    const rawLast = level.hints.at(-1),
      last: string = typeof rawLast === "string" ? rawLast : rawLast.text,
      command = last.match(/Escribe(?: exactamente)?: (.+?)(?: y abre | y abre con |$)/)?.[1];
    if (!command) {
      assert.match(last, /Desde tu carpeta personal: (.+)$/, "pista final del nivel " + level.id);
      assert.match(out(level.id, last.match(/: (.+)$/)![1]), /Precios de fruta · otoño/);
      continue;
    }
    const result = out(level.id, command);
    assert.doesNotMatch(result, /orden no encontrada|no existe|no admite/, `nivel ${level.id}: ${command} → ${result}`);
    if (level.id===8) assert.match(result,new RegExp(KEY));
    else assert.ok(result.trim().length>0,"la ayuda produce una observación útil");
  }
});

test("El nivel 7 tiene un único origen ganador y las fichas no señalan una clave artificial", () => {
  for (const seed of ["a", "b", "c", "d"]) {
    const m = machine(7, seed);
    const cards = run(m, HOME, "grep -r Equipo /srv/tienda/registros/origenes").output.trim().split("\n");
    assert.equal(cards.length, 9);
    assert.equal(cards.filter((line) => line.includes("lector de códigos")).length, 1);
    assert.doesNotMatch(cards.join("\n"),new RegExp(KEY));
    assert.equal(new Set(cards.map((line) => line.split(":")[0])).size,9);
  }
});

test("La terminal es de solo lectura, rechaza encadenados peligrosos y respeta permisos", () => {
  const m = machine(6);
  for (const line of ["rm -rf /", "touch x", "echo hola > x", "cat a; ls", "ls && ls", "echo $(whoami)", "sudo cat /srv/tienda/privado/nominas.txt"])
    assert.match(run(m, HOME, line).output, /solo lectura|no admite|administración/, line);
  assert.match(run(m, HOME, "grep -r gerencia /srv/tienda/privado").output, /permiso denegado/);
  assert.doesNotMatch(run(m, HOME, "grep -r gerencia /srv/tienda/privado").output, /Nóminas/);
  assert.equal(run(m, "/no/existe", "pwd").output, HOME + "\n");
  assert.equal(run(m, HOME, "cd /srv/tienda/privado").cwd, "/srv/tienda/privado");
  assert.match(run(m, HOME, "cd bienvenida").output, /no existe/);
  assert.match(run(m, HOME, "nmap 10.0.0.1").output, /orden no encontrada/);
  assert.ok(run(m, HOME, "x".repeat(600)).output.includes("demasiado larga"));
});

test("Los tropiezos de principiante reciben una pista que explica la regla sin dar la respuesta", () => {
  const m = machine(1);
  assert.match(run(m, HOME, "LS").output, /orden no encontrada[\s\S]*minúsculas: ls/);
  assert.match(run(m, HOME, "cd..").output, /falta un espacio[\s\S]*cd \.\./);
  assert.match(run(m, HOME, "ls-l").output, /falta un espacio[\s\S]*ls -l/);
  assert.match(run(m, HOME, "catbienvenida.txt").output, /falta un espacio[\s\S]*cat bienvenida\.txt/);
  assert.match(run(m, HOME, "bienvenida.txt").output, /no una orden/);
  assert.match(run(m, HOME, "sl").output, /¿querías escribir ls\?/);
  assert.doesNotMatch(run(m, HOME, "hola").output, /Pista/);
  // El nombre casi bien escrito recibe la regla, nunca el nombre.
  for (const line of ["cat bienvenida", "cat Bienvenida.txt", "cat bienvenda.txt"]) {
    const output = run(m, HOME, line).output;
    assert.match(output, /no existe el archivo[\s\S]*Pista/, line);
    assert.doesNotMatch(output.split("Pista")[1], /bienvenida\.txt/, line);
  }
  assert.doesNotMatch(run(m, HOME, "cat nota.txt").output, /Pista/);
  // Una orden de red que todavía no existe en el Acto I no se sugiere.
  assert.doesNotMatch(run(m, HOME, "nmpa 10.0.0.1").output, /nmap/);
  // Un archivo oculto no se insinúa a quien todavía no ha aprendido a listarlo.
  assert.doesNotMatch(run(machine(3), HOME, "cat soporte/nota-noche").output, /Pista/);
});

test("Órdenes básicas: rutas, comodines, tuberías, opciones y completado", () => {
  const m = machine(2);
  assert.equal(prompt(m, HOME + "/documentos"), "aprendiz@trastienda:~/documentos$");
  assert.equal(run(m, HOME + "/documentos", "cd ..").cwd, HOME);
  assert.equal(run(m, HOME + "/documentos", "cd").cwd, HOME);
  assert.equal(run(m, HOME, "ls documentos/proveedores/fruta/*otono*").output, "documentos/proveedores/fruta/precios-otono.txt\n");
  assert.equal(run(m, HOME, "cat documentos/catalogo/sabores.txt | grep -c a").output, "3\n");
  assert.equal(run(m, HOME, "cat documentos/catalogo/sabores.txt | sort -r | head -n 1").output, "Pera del huerto\n");
  assert.equal(run(m, HOME, "wc -l documentos/catalogo/sabores.txt").output, "3 documentos/catalogo/sabores.txt\n");
  assert.equal(run(m, HOME, 'echo "hola mundo" | base64 | base64 -d').output, "hola mundo\n");
  assert.equal(run(m, HOME, "grep -in PERA documentos/catalogo/sabores.txt").output, "2:Pera del huerto\n");
  assert.match(run(m, HOME, "find . -type d -name fruta").output, /^\.\/documentos\/proveedores\/fruta\n$/);
  assert.match(run(m, HOME, "man grep").output, /Ejemplo: grep/);
  assert.deepEqual(completions(m, HOME, "doc", false), ["documentos/"]);
  assert.deepEqual(completions(m, HOME, "ca", true), ["cat"]);
  assert.equal(run(m, HOME, "less documentos/catalogo/sabores.txt").output, run(m, HOME, "cat documentos/catalogo/sabores.txt").output);
  assert.equal(run(m, HOME, "more documentos/catalogo/sabores.txt").output, run(m, HOME, "cat documentos/catalogo/sabores.txt").output);
  assert.match(run(m, HOME, "cat documentos").output, /es un directorio[\s\S]*ls documentos/);
  assert.match(run(m, HOME, "cd documentos/catalogo/sabores.txt").output, /no es un directorio[\s\S]*cat/);
  assert.match(run(m, HOME, "documentos").output, /es una carpeta[\s\S]*cd documentos/);
});

let lab: Awaited<ReturnType<typeof startLab>>;
before(async () => {
  lab = await startLab();
});
after(async () => {
  await lab.stop();
});

test("La API exige fuente observada y decisión, guarda notas y abre el siguiente nivel", async () => {
  const c = makeClient(lab.classroom);
  await c.init();
  let overview = (await c.request("/api/season2")).data;
  assert.equal(overview.active, 1);
  assert.equal(overview.levels[1].title, "Nivel cerrado");
  assert.equal((await c.request("/api/season2/levels/2")).status, 403);
  const level = (await c.request("/api/season2/levels/1")).data;
  assert.equal(level.debrief, undefined);
  assert.equal(level.hints.length, 0);
  assert.doesNotMatch(JSON.stringify(level), /UG-[0-9a-f]{4}-/);

  const exec = async (n: number, line: string, cwd?: string) => (await c.request(`/api/season2/levels/${n}/exec`, { line, cwd })).data;
  const note = (await exec(1, "cat bienvenida.txt")).output as string;
  const key = KEY;
  const moved = await exec(1, "cd /srv");
  assert.match(moved.output, /no existe/);

  const takeaway = "He aprendido a mirar dónde estoy y a leer un archivo.";
  assert.equal((await c.request('/api/season2/levels/1/key',{key})).status,409);
  assert.equal((await c.request('/api/season2/levels/1/decision',{answer:{source:'/home/aprendiz/horario.txt',purpose:'explorar'}})).status,400);
  assert.equal((await c.request('/api/season2/levels/1/notes',{takeaway:'x'.repeat(401)})).status,400);
  const hint = (await c.request("/api/season2/levels/1/hint", {})).data;
  assert.equal(hint.hints.length, 1);
  assert.equal(hint.hintsLeft, 2);

  const done = await c.request("/api/season2/levels/1/decision", {answer:{source:"~/bienvenida.txt",purpose:"Explorar"}});
  await c.request("/api/season2/levels/1/notes",{takeaway});
  assert.equal(done.status, 200);
  assert.equal(done.data.level.completed, true);
  assert.ok(done.data.level.red && done.data.level.blue && done.data.level.closing);
  assert.equal(done.data.overview.active, 2);

  const other = makeClient(lab.classroom);
  await other.init();
  assert.equal(done.data.overview.acts.length, 4);
  assert.equal(done.data.overview.total, 22);
  const short = await c.request("/api/season2/levels/2/exec", { line: "nmap 10.10.1.1" });
  assert.match(short.data.output, /orden no encontrada/, "las órdenes de red no existen todavía en el Acto I");
  const stolen = await other.request("/api/season2/levels/1/key", { key, takeaway });
  assert.equal(stolen.status, 409, "la clave de otra partida no sirve");

  await lab.restart();
  overview = (await c.request("/api/season2")).data;
  assert.equal(overview.active, 2);
  assert.equal((await c.request("/api/season2/levels/1")).data.takeaway, takeaway);
  const state = (await c.request("/api/state")).data;
  assert.equal(Object.keys(state.campaign.entries).length, 0, "la Temporada 1 no cambia");

  // El nivel 2 acepta formato humano equivalente (p. ej. €/kg) y rechaza un precio distinto
  const priceText = (await exec(2, "cat documentos/proveedores/fruta/precios-otono.txt")).output as string;
  const price = priceText.match(/Pera\s+([\d,]+)/)![1];
  assert.equal((await c.request("/api/season2/levels/2/decision", { answer: { source: "documentos/proveedores/fruta/precios-otono.txt", price: "0,95 €/kg" } })).status, 400);
  assert.equal((await c.request("/api/season2/levels/2/decision", { answer: { source: "documentos/proveedores/fruta/precios-otono.txt", price: `${price} €/kg` } })).status, 200);
});
