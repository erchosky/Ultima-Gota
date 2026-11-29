import { existsSync } from "node:fs";
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:net";
const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 24) {
  console.error(
    "Última Gota necesita Node.js 24 LTS o posterior. Versión detectada: " + process.versions.node + ".",
  );
  process.exit(1);
}
const origin = process.env.UG_CLASSROOM_ORIGIN ?? "http://localhost:4310";
const endpoints = [origin, process.env.UG_STORE_ORIGIN ?? "http://127.0.0.1:4311", process.env.UG_CONTROL_ORIGIN ?? `http://127.0.0.1:${process.env.UG_CONTROL_PORT ?? 4313}`];
for (const endpoint of endpoints) {
  const port = Number(new URL(endpoint).port);
  try {
    await new Promise((resolve,reject)=>{
      const server=createServer();server.once("error",reject);
      server.listen(port,process.env.UG_BIND??"127.0.0.1",()=>server.close(resolve));
    });
  } catch {
    console.error(`El puerto ${port} ya está ocupado. Detén la copia anterior de Última Gota en su terminal y vuelve a ejecutar npm run jugar desde esta carpeta. No se ha iniciado ni sustituido ninguna partida.`);
    process.exit(1);
  }
}
function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit",shell:process.platform==="win32" });
  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}
if (!existsSync("node_modules/playwright/package.json")) run("npm", ["ci"]);
const { chromium } = await import("playwright");
if (!existsSync(chromium.executablePath()))
  run("npx", ["playwright", "install", "chromium"]);
run("npm", ["run", "build"]);
const child = spawn("npm", ["start"], { stdio: "inherit",shell:process.platform==="win32" });
let stopping = false;
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    stopping = true;
    child.kill(signal);
  });
child.on("exit", (code) => {
  process.exitCode = code ?? 0;
});
for (let attempt = 0; attempt < 60 && !stopping; attempt++) {
  try {
    if ((await fetch(origin + "/health")).ok) {
      console.log("Abre el escritorio: " + origin);
      const command =
        process.platform === "darwin"
          ? "open"
          : process.platform === "win32"
            ? "explorer.exe"
            : "xdg-open";
      const opener = spawn(command, [origin], { stdio: "ignore" });
      opener.on("error", () => {});
      opener.unref();
      break;
    }
  } catch {}
  await new Promise((resolve) => setTimeout(resolve, 250));
}
