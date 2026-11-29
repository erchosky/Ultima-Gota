import assert from "node:assert/strict";
import {chromium} from "playwright";
import AxeBuilder from "@axe-core/playwright";
import {mkdir,writeFile,mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {startLab} from "../support/lab.ts";
import {exerciseFive} from "../support/season-five.ts";
import type {Action} from "../../services/revision/lab.ts";

const lab=await startLab(),browser=await chromium.launch(),dir="output/temporada-5/ui";
await mkdir(dir,{recursive:true});
const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage();
const errors:string[]=[],checks:string[]=[];
page.on("pageerror",e=>errors.push(e.message));
page.on("console",m=>{if(m.type()==="error")errors.push(m.text());});
const record=(message:string)=>{checks.push(message);console.log("✓ "+message);};
let level=1;
async function send(a:Action) {
  const response=page.waitForResponse(r=>r.url().endsWith(`/api/season5/levels/${level}/action`) && r.request().method()==="POST");
  if(a.kind==="exec") {
    const input=page.getByLabel("Orden para la terminal",{exact:true});
    const previous=await page.locator("[data-terminal-output] > pre").count();
    await input.fill(a.line);await input.press("Enter");
    const r=await response,result=await r.json();assert.equal(r.status(),200,JSON.stringify(result));
    await page.waitForFunction(prev=>document.querySelectorAll("[data-terminal-output] > pre").length > prev,previous);
    return result;
  }
  for(const [id,answer] of Object.entries(a.answers)) {
    await page.locator(`[id="relation-${id}"]`).selectOption(answer.value);
    if(answer.evidence)await page.locator(`[id="source-${id}"]`).selectOption(answer.evidence);
  }
  if(a.order) {
    for(let target=0;target<a.order.length;target++) {
      let current=await page.locator("[data-event-id]").evaluateAll(els=>els.map(el=>el.getAttribute("data-event-id")));
      while(current.indexOf(a.order[target])>target) {
        await page.getByRole("button",{name:`Subir: ${a.order[target]}`,exact:true}).click();
        current=await page.locator("[data-event-id]").evaluateAll(els=>els.map(el=>el.getAttribute("data-event-id")));
      }
    }
  }
  if(a.measures)for(const m of a.measures) {
    // La casilla y el selector pertenecen a la misma medida; se opera la interfaz visible.
    const index=["segmentar","cuentas","sesiones","claves","apagar","ocultar","culpar","comprar"].indexOf(m.id);
    await page.locator(".revision-measure input[type=checkbox]").nth(index).check();
    await page.locator(`[id="owner-${m.id}"]`).selectOption(m.owner);
  }
  await page.getByRole("button",{name:"Contrastar el tablero",exact:true}).click();
  const r=await response,result=await r.json();assert.equal(r.status(),200,JSON.stringify(result));
  await page.getByRole("status").filter({hasText:"Relaciones comprobadas"}).first().waitFor();
  return result;
}
try {
  await page.goto(lab.classroom+"/revision");
  await page.getByRole("heading",{level:1,name:"El cable de la gestoría",exact:true}).waitFor();
  await page.screenshot({path:dir+"/01-inicio.png"});
  for(level=1;level<=16;level++) {
    if(level===1) {
      await page.getByRole("button",{name:"Preguntar a quien estaba allí",exact:true}).click();
      await page.getByText("Nico · lo que vivió",{exact:false}).waitFor();
    }
    if(level===11) {
      await send({kind:"exec",line:"cat /copias/merceria/factura.txt"});
      await send({kind:"exec",line:"parar"});assert.equal(await page.getByRole("heading",{name:"Nivel resuelto",exact:true}).count(),0);
      await page.getByText("Restablecer la copia",{exact:true}).first().click();
      await page.getByRole("button",{name:"Restablecer la copia",exact:true}).click();
      await page.waitForFunction(()=>JSON.parse(window.render_game_to_text!()).board.violated === false);
    }
    await exerciseFive(level,{send,fix:async choice=>{
      const quiz=page.locator(".fix-quiz");
      await quiz.getByRole("radio").nth((choice+1)%3).check();
      await quiz.getByRole("button",{name:/Proponer este arreglo|Cambiar mi propuesta/}).click();
      await quiz.getByRole("status").waitFor();
      await quiz.getByRole("radio").nth(choice).check();
      await quiz.getByRole("button",{name:/Proponer este arreglo|Cambiar mi propuesta/}).click();
      await page.waitForFunction(()=>JSON.parse(window.render_game_to_text!()).checks.patched === true);
    }});
    await page.getByRole("heading",{name:"Nivel resuelto",exact:true}).waitFor();
    const state=JSON.parse(await page.evaluate("window.render_game_to_text()"));assert.equal(state.level,level);assert.equal(state.completed,true);
    if([4,6,9,10,11,12,13,14,15,16].includes(level)) {
      await page.locator(level>=12?".revision-board":".revision-tool").scrollIntoViewIfNeeded();
      await page.screenshot({path:`${dir}/${String(level).padStart(2,"0")}-jugado.png`});
    }
    if([1,9,13,15,16].includes(level)) {
      const axe=await new AxeBuilder({page}).analyze();assert.deepEqual(axe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),[],`axe T5-${level}`);
    }
    if(level===13 || level===16) {
      await page.setViewportSize({width:375,height:812});
      assert.ok(await page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"),`sin desbordamiento móvil en ${level}`);
      await page.locator(".revision-board").scrollIntoViewIfNeeded();await page.screenshot({path:`${dir}/${level}-movil.png`});
      await page.setViewportSize({width:1440,height:1000});
    }
    if(level===16) {
      await page.locator(".common-notes summary").click();
      await page.locator(".common-notes").getByLabel("Qué he visto o hecho",{exact:true}).fill("Separé las tres historias sin atribuir una identidad a visitante-17.");
      await page.getByRole("button",{name:"Guardar notas",exact:true}).click();await page.getByText("Notas guardadas. Puedes cambiarlas cuando quieras.",{exact:true}).waitFor();
    }
    record(`T5-${level}: recorrido completo con herramientas, tablero y cierre en la interfaz`);
    if(level<16)await page.getByRole("button",{name:/Abrir el siguiente nivel →|Empezar el siguiente acto →/}).click();
  }
  await page.reload();await page.getByRole("heading",{name:"Lo que podemos afirmar",exact:true}).waitFor();
  await page.getByRole("heading",{name:"Nivel resuelto",exact:true}).waitFor();
  assert.equal(new URL(page.url()).pathname,"/revision/16");
  await page.getByRole("button",{name:"Cuaderno de campo (16)",exact:true}).click();
  await page.getByRole("region",{name:"Cuaderno de campo",exact:true}).getByText("Separé las tres historias",{exact:false}).waitFor();
  record("Enlace directo, recarga, cuaderno y progreso de los dieciséis niveles conservados");
  // Cliente de la skill original, con resolución explícita de la dependencia local.
  const temporary=await mkdtemp(join(tmpdir(),"ug-game-client-"));
  try {
    const loader=join(temporary,"loader.mjs"),playwright=pathToFileURL(resolve("node_modules/playwright/index.mjs")).href;
    await writeFile(loader,`export async function resolve(s,c,n){if(s==='playwright')return {url:${JSON.stringify(playwright)},shortCircuit:true};return n(s,c);}`);
    await promisify(execFile)(process.execPath,["--experimental-loader",loader,"/Users/erchosky/.codex/skills/develop-web-game/scripts/web_game_playwright_client.js","--url",lab.classroom+"/revision","--click-selector","button.howto-toggle","--actions-json",'{"steps":[{"buttons":[],"frames":2}]}',"--iterations","1","--screenshot-dir",resolve(dir,"skill")],{timeout:30000});
    record("Cliente Playwright de la skill: pantalla y estado legible capturados en una partida aparte");
  }finally{await rm(temporary,{recursive:true,force:true});}
  assert.deepEqual(errors,[]);
  await writeFile(dir+"/report.json",JSON.stringify({passed:true,checks,errors},null,2));
}catch(e) {
  await page.screenshot({path:dir+"/fallo.png"});await writeFile(dir+"/report.json",JSON.stringify({passed:false,checks,errors,failure:String(e)},null,2));throw e;
}finally{await browser.close();await lab.stop();}
