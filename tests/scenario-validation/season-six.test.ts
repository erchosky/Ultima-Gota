import { test } from "node:test";
import assert from "node:assert/strict";
import { GuardiaLab, type Action, type ViewState } from "../../services/guardia/lab.ts";
import { fixtures, COPIES, digest } from "../../services/guardia/world.ts";
import { exerciseSix } from "../support/season-six.ts";
import { startLab, makeClient } from "../support/lab.ts";

const ALL: ViewState = { account: "", source: "", text: "", days: 0, normalize: false, group: "none", hide: [] };
const make = (n: number, seed = "guardia") => new GuardiaLab(n, seed, (id) => "CT-0000-" + id.slice(0, 4));
const run = (lab: GuardiaLab, id: string) => lab.act({ kind: "run", id }).output;
const on = (lab: GuardiaLab, id: string, values?: Record<string, string>) => lab.act({ kind: "measure", id, on: true, values }).output;
const off = (lab: GuardiaLab, id: string) => lab.act({ kind: "measure", id, on: false }).output;
const lights = (lab: GuardiaLab) => Object.fromEntries(lab.desk().lights.map((light) => [light.id, light.ok]));

for (let n = 1; n <= 22; n++) test(`T6-${n}: encargo resuelto por efectos en doce partidas`, async () => {
  for (let variant = 0; variant < 12; variant++) {
    const lab = make(n, "partida-" + variant);
    assert.equal(lab.done, false);
    await exerciseSix(n, { send: async (a) => lab.act(a) });
    assert.equal(lab.done, true, `partida ${variant}: ${JSON.stringify(lab.view())} ${lab.desk().last}`);
    const restored = new GuardiaLab(n, "partida-" + variant, (id) => "CT-0000-" + id.slice(0, 4), lab.snapshot());
    assert.deepEqual(restored.view(), lab.view()); assert.deepEqual(restored.desk(), lab.desk());
  }
});

test("T6: mirar, abrir y contestar en blanco no cierra ningún encargo; la vista no lleva soluciones", () => {
  for (let n = 1; n <= 22; n++) {
    const lab = make(n);
    lab.act({ kind: "view", view: ALL }); lab.act({ kind: "view", view: { ...ALL, normalize: true, group: "origin" } });
    for (const e of lab.desk().visor.events.slice(0, 5)) lab.act({ kind: "open", what: "event", id: e.id });
    lab.act({ kind: "answer", answers: {} }); run(lab, "abuso"); run(lab, "tienda");
    assert.equal(lab.done, false, `nivel ${n}`);
    const sent = JSON.stringify(lab.desk());
    for (const secret of ['"tag"', "tere-pedido", "mant-login", "inyeccion", "e-antigua", "mensaje-dani", "aviso-ayer", fixtures("guardia").key]) assert.equal(sent.includes(secret), false, `nivel ${n}: ${secret}`);
  }
  assert.notEqual(fixtures("a").slow, fixtures("b").slow);
});

test("T6-5: esconder la máquina entera esconde también lo que importa", () => {
  const lab = make(5), noise = lab.act({ kind: "view", view: ALL }).desk.visor.events.find((e) => e.action.startsWith("ERR_LECTURA"))!;
  const login = lab.desk().visor.events.find((e) => e.origin === noise.origin && e.id !== noise.id && !e.action.startsWith("ERR"))!;
  lab.act({ kind: "open", what: "event", id: login.id });
  lab.act({ kind: "view", view: { ...ALL, hide: [{ field: "origin", value: noise.origin }] } });
  assert.match(lab.act({ kind: "answer", answers: { otro: login.id } }).output, /apartado también/);
  assert.equal(lab.done, false);
  assert.match(lab.act({ kind: "answer", answers: { otro: login.id } }).output, /apartado/);
  lab.act({ kind: "view", view: ALL });
  assert.match(lab.act({ kind: "answer", answers: { otro: login.id } }).output, /sigue a la vista/);
  lab.act({ kind: "view", view: { ...ALL, hide: [{ field: "action", value: noise.action }] } });
  lab.act({ kind: "answer", answers: { otro: login.id } });
  assert.equal(lab.done, true);
});

test("T6-12 y 13: la firma se verifica de verdad; origen declarado, clave nueva y horario no arreglan nada", () => {
  const lab = make(12);
  assert.match(run(lab, "enviar-sin-firma"), /ACEPTADO/);
  on(lab, "solo-origen"); assert.match(run(lab, "abuso"), /SIGUE PASANDO/);
  off(lab, "solo-origen"); on(lab, "sin-avisos");
  assert.doesNotMatch(run(lab, "abuso"), /SIGUE PASANDO/); assert.equal(lights(lab).repartir, false);
  off(lab, "sin-avisos"); on(lab, "exigir-firma");
  assert.match(run(lab, "enviar-sin-firma"), /rechazado/); assert.equal(lights(lab).repartir, true);
  const replay = make(13);
  assert.match(run(replay, "reenviar"), /ACEPTADO/);
  on(replay, "solo-horario"); assert.match(run(replay, "abuso"), /SIGUE PASANDO/); off(replay, "solo-horario");
  on(replay, "cambiar-clave"); assert.doesNotMatch(run(replay, "abuso"), /SIGUE PASANDO/); assert.equal(lights(replay).repartir, false, "la PDA sigue firmando con la clave antigua");
  off(replay, "cambiar-clave"); on(replay, "unico");
  assert.match(run(replay, "reenviar"), /rechazado/); assert.equal(lights(replay).repartir, true);
});

test("T6-15 a 18: una medida ancha es otra avería; cambiarla invalida las comprobaciones", () => {
  const f = fixtures("guardia"), block = make(15);
  on(block, "bloquear-rango", { rango: f.range });
  assert.doesNotMatch(run(block, "abuso"), /SIGUE PASANDO/); assert.match(run(block, "tienda"), /ROJO.*Tere/); assert.equal(block.done, false);
  off(block, "bloquear-rango"); assert.equal(block.view().blocked, false, "deshacer invalida la comprobación anterior");
  on(block, "bloquear-origen", { origen: f.bruno }); assert.match(run(block, "abuso"), /SIGUE PASANDO/); assert.match(run(block, "tienda"), /Bruno/);
  assert.match(on(block, "bloquear-origen", { origen: "8.8.8.8" }), /falta un dato/);
  const session = make(16);
  on(session, "cambiar-clave-cuenta", { cuenta: f.victim });
  assert.match(run(session, "abuso"), /sesión abierta.*SIGUE PASANDO/, "cambiar la clave no cierra la sesión abierta");
  on(session, "cerrar-sesiones", { cuenta: "todas" }); assert.doesNotMatch(run(session, "abuso"), /SIGUE PASANDO/); assert.equal(lights(session).pedir, false);
  on(session, "cerrar-sesiones", { cuenta: f.victim }); on(session, "borrar-cuenta", { cuenta: f.victim }); assert.equal(lights(session).pedir, false);
  const wall = make(17);
  on(wall, "cerrar-resto"); assert.match(run(wall, "tienda"), /NO FUNCIONA/);
  on(wall, "regla-paso", { desde: "obrador", hacia: "disco", puerto: "22" }); assert.match(run(wall, "abuso"), /22\): SIGUE PASANDO/); assert.match(run(wall, "tienda"), /NO FUNCIONA/);
  on(wall, "regla-paso", { desde: "web", hacia: "disco", puerto: String(f.copyPort) }); assert.match(run(wall, "tienda"), /NO FUNCIONA/);
  off(wall, "cerrar-resto"); assert.match(run(wall, "abuso"), /SIGUE PASANDO/);
  const shop = make(18);
  assert.equal(lights(shop).pagar, false, "la avería se ve antes de tocar nada");
  on(shop, "restaurar", { copia: "copia-a", alcance: "todo" }); assert.deepEqual([lights(shop).pagar, lights(shop).preparar], [true, false]);
  on(shop, "restaurar", { copia: COPIES[f.badCopy], alcance: "solo-precios" }); assert.match(run(shop, "abuso"), /SIGUE PASANDO/);
  on(shop, "restaurar", { copia: "copia-a", alcance: "solo-pedidos" }); assert.deepEqual([lights(shop).pagar, lights(shop).preparar], [false, false]);
});

test("T6-18: restaurar conserva datos concretos y una copia alterada no coincide con el resumen independiente", async () => {
  const lab = make(18), before = lab.desk().recovery!;
  assert.equal(before.orders.length, 3);
  for (const order of before.orders) {
    assert.ok(order.number > 0 && order.owner && order.amount.endsWith(" €"));
    assert.equal(order.status, "pendiente de preparar");
  }
  on(lab, "restaurar", { copia: "copia-a", alcance: "todo" });
  assert.deepEqual(lab.desk().recovery!.orders, []);
  on(lab, "restaurar", { copia: "copia-a", alcance: "solo-precios" });
  assert.deepEqual(lab.desk().recovery!.orders, before.orders);
  assert.equal(lab.desk().recovery!.prices.length, 6);
  assert.ok(lab.desk().recovery!.prices.every((p) => p.price !== "0,00 €"));
  await exerciseSix(18, { send: async (a) => lab.act(a) });
  const report = run(lab, "tienda");
  for (const order of before.orders) assert.ok(report.includes(`${order.number} · ${order.owner} · ${order.amount}`));
  const f = fixtures("guardia");
  assert.equal(digest(f, 0, true).replaceAll(" ", "").length, 64, "SHA-256 completo");
  assert.equal(digest(f, 0, true), digest(f, 0, false));
  assert.notEqual(digest(f, f.badCopy, true), digest(f, f.badCopy, false));
});

test("T6-19 y 20: una regla avisa de más o se le escapa algo; una excepción se mide por lo que abre", () => {
  const f = fixtures("guardia"), rule = make(19);
  on(rule, "regla-aviso", { agrupar: "cuenta", contar: "fallos", umbral: "3", ventana: "una-hora" });
  assert.match(run(rule, "abuso"), /SIGUE PASANDO[\s\S]*bruno/); assert.match(run(rule, "tienda"), /Bruno.*NO FUNCIONA/);
  on(rule, "regla-aviso", { agrupar: "origen", contar: "distintos", umbral: "2", ventana: "un-dia" });
  assert.doesNotMatch(run(rule, "abuso").split("\n")[0], /SIGUE PASANDO/); assert.match(run(rule, "tienda"), /camareros.*NO FUNCIONA/);
  on(rule, "regla-aviso", { agrupar: "origen", contar: "distintos", umbral: "5", ventana: "un-dia" });
  const report = run(rule, "abuso");
  assert.match(report, /SE LE ESCAPA/); assert.ok(report.includes(f.slow)); assert.doesNotMatch(run(rule, "tienda"), /NO FUNCIONA/);
  assert.equal(rule.done, false, "falta reconocer lo que la regla no ve");
  const scope = make(20);
  assert.match(run(scope, "abuso"), /ServiBarrio.*SIGUE PASANDO/);
  on(scope, "excepcion-dani", { alcance: "ancha" }); assert.match(run(scope, "abuso"), /obrador: SIGUE PASANDO/);
  on(scope, "excepcion-dani", { alcance: "ninguna" }); on(scope, "acceso-arturo", { alcance: "ninguno" }); on(scope, "alerta-impresora", { decision: "retirar" });
  const work = run(scope, "tienda");
  assert.match(work, /Dani.*NO FUNCIONA/); assert.match(work, /contrato.*NO FUNCIONA/); assert.match(run(scope, "abuso"), /impresora.*SIGUE PASANDO/);
});

test("T6-21 y 22: el ensayo no se gana cerrando la tienda; sobre Dani se aceptan dos decisiones y ninguna deja el turno a la vista", async () => {
  const drill = make(21);
  await exerciseSix(21, { send: async (a) => drill.act(a) });
  on(drill, "cerrar-portal"); assert.match(run(drill, "tienda"), /ROJO/); assert.equal(drill.done, false);
  off(drill, "cerrar-portal"); on(drill, "cortar-wifi"); assert.equal(lights(drill).repartir, false);
  const early = make(21);
  early.act({ kind: "answer", answers: {} }); assert.match(run(early, "abuso"), /Correo falso a Vera: SIGUE PASANDO/);
  for (const decision of ["mantener", "retirar"]) {
    const lab = make(22, "final-" + decision);
    await exerciseSix(22, { send: async (a) => lab.act(a) });
    on(lab, "lector-dani", { decision });
    assert.equal(lab.done, false); run(lab, "abuso");
    assert.match(run(lab, "tienda"), decision === "mantener" ? /lo mantiene Dani/ : /lo mantiene Sam/);
    assert.equal(lab.done, true, decision);
    on(lab, "turno-dani", { decision: "mantener" }); assert.match(run(lab, "abuso"), /móvil de Dani: SIGUE PASANDO/);
    on(lab, "turno-dani", { decision: "retirar" }); on(lab, "acceso-arturo", { alcance: "ninguno" }); assert.match(run(lab, "tienda"), /contrato.*NO FUNCIONA/);
  }
  const blame = make(22);
  const base: Action = { kind: "answer", answers: { dueno: "sam", hechos: "solo-aviso" } };
  blame.act(base); assert.equal(blame.proof, false);
});

test("T6: API completa, reanudación, aislamiento, curiosidades y exportación compatible", async () => {
  const app = await startLab();
  try {
    const c = makeClient(app.classroom); await c.init();
    assert.equal((await c.request("/api/season6/levels/2")).status, 403);
    const initial = (await c.request("/api/season6/levels/1")).data;
    for (const field of ["closing", "debrief", "snapshot", "solution"]) assert.equal(initial[field], undefined);
    assert.deepEqual(initial.hints, []); assert.deepEqual(initial.desk.raw, {});
    const codes: string[] = [];
    const keep = (text: string) => { const code = text.match(/CT-[0-9a-f]{4}-[0-9a-f]{4}/)?.[0]; if (code) codes.push(code); };
    for (let n = 1; n <= 22; n++) {
      const base = `/api/season6/levels/${n}`;
      const send = async (a: any) => { const r = await c.request(base + "/action", a); assert.equal(r.status, 200, JSON.stringify(r.data)); return r.data; };
      if (n === 12) { await send({ kind: "run", id: "enviar-sin-firma" }); await app.restart(); assert.ok((await c.request(base)).data.desk.visor.total > 0); }
      await exerciseSix(n, { send });
      const level = (await c.request(base)).data;
      assert.equal(level.completed, true, `nivel ${n}`);
      const events = (await send({ kind: "view", view: ALL })).desk.visor.events;
      const find = (start: string) => events.find((e: any) => e.action.startsWith(start));
      if (n === 1) { keep((await send({ kind: "open", what: "event", id: events.find((e: any) => e.account === "alba" && e.action.startsWith("pedido creado")).id })).output); keep((await send({ kind: "open", what: "event", id: find("primer arranque").id })).output); }
      if (n === 11) keep((await send({ kind: "open", what: "mail", id: "emergencia" })).output);
      if (n === 17) keep((await send({ kind: "open", what: "doc", id: "libreta" })).output);
      if (n === 18) keep((await send({ kind: "open", what: "event", id: find("actualización de precios").id })).output);
      if (n === 21) keep((await send({ kind: "open", what: "event", id: find("nota de mantenimiento").id })).output);
    }
    assert.equal((await c.request("/api/season6")).data.finished, true);
    assert.equal(codes.length, 6);
    for (const code of codes) { assert.equal((await c.request("/api/season6/curiosities", { code })).status, 200); assert.equal((await c.request("/api/season5/curiosities", { code })).status, 400); }
    assert.equal((await c.request("/api/season6")).data.curiosities.filter((x: any) => x.found).length, 6);
    const another = makeClient(app.classroom); await another.init();
    assert.equal((await another.request("/api/season6")).data.active, 1);
    const mine = (await c.request("/api/season6/levels/7/action", { kind: "view", view: ALL })).data.desk.visor.events.map((e: any) => e.origin).join();
    assert.equal((await another.request("/api/season6/levels/7/action", { kind: "view", view: ALL })).status, 403);
    assert.notEqual(mine, (await another.request("/api/season6/levels/1/action", { kind: "view", view: ALL })).data.desk.visor.events.map((e: any) => e.origin).join());
    for (const bad of [{ kind: "exec", line: "ls" }, { kind: "view", view: { ...ALL, days: 9 } }, { kind: "answer", answers: [] }, { kind: "measure", id: "x", on: "si" }, { kind: "open", what: "file", id: "../etc" }])
      assert.equal((await c.request("/api/season6/levels/22/action", bad)).status, 400, JSON.stringify(bad));
    await c.request("/api/season6/levels/1/notes", { takeaway: "Primero mirar qué es un día normal." });
    const exported = (await c.request("/api/export")).data; assert.equal(exported.format, "ug-progress/1"); assert.equal(exported.seasons.six.length, 23);
    assert.equal(JSON.stringify(exported).includes("opened"), false);
    const imported = await c.request("/api/campaigns/import", exported); assert.equal(imported.status, 200);
    await c.request("/api/campaigns/restore", { id: imported.data.archiveId });
    assert.equal((await c.request("/api/season6")).data.finished, true);
    assert.equal((await c.request("/api/season6")).data.curiosities.filter((x: any) => x.found).length, 6);
    assert.equal((await c.request("/api/season6/notebook")).data.notes[0].takeaway, "Primero mirar qué es un día normal.");
    assert.equal((await c.request("/api/season5")).data.active, 1);
    const legacy = structuredClone(exported); delete legacy.seasons.six;
    const old = await c.request("/api/campaigns/import", legacy); assert.equal(old.status, 200);
    await c.request("/api/campaigns/restore", { id: old.data.archiveId });
    assert.equal((await c.request("/api/season6")).data.active, 1, "una exportación antigua sin T6 sigue siendo válida");
  } finally { await app.stop(); }
});
