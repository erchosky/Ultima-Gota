# Arquitectura

Cómo está hecho el juego, dónde vive cada cosa y cómo añadir contenido sin romper nada.

## Visión general

TypeScript en todo. React + Vite para las dos interfaces, Express para las dos API y SQLite (`node:sqlite`) para guardar. Un solo comando lo arranca todo en el propio ordenador.

| Pieza | Qué es | Dirección |
|---|---|---|
| **Escritorio** (`apps/classroom` + `services/classroom-api`) | La aplicación principal: expedientes, temporadas, cuaderno, profesor | `http://localhost:4310` |
| **Tienda** (`apps/storefront` + `services/store-api`) | La web de zumos que se investiga en la Temporada 1 | `http://127.0.0.1:4311` |
| **Canal de control** | Comunicación autenticada entre los dos servicios. No es para el jugador | `127.0.0.1:4313` |

Escritorio y tienda usan nombres de máquina distintos (`localhost` y `127.0.0.1`) **a propósito**: así el navegador mantiene separadas sus cookies. No los unifiques.

Las Temporadas 2 a 6 no usan la tienda: viven enteras dentro del escritorio.

La ruta principal `/` (junto a `/barrio`, manteniendo compatibilidad con `/tienda-2d` y las rutas directas de cada temporada) carga bajo demanda `ShopPreview.tsx`, `apps/classroom/src/assets/` (`tienda-ilustrada.webp`, 5 estancias ilustradas, 13 retratos de cómic con aprendizaje de delantal, 6 escenas en `scenes/` y 4 viñetas de objetos en `objects/`) y `apps/classroom/src/world/`: una vista de aventura narrativa ilustrada por estancias sin motor gráfico ni `<canvas>` (`portraits.ts`, `rooms.ts`, `dialogue.ts`, `sound.ts`) sincronizada con SQLite mediante `/api/world` (`services/classroom-api/world.ts`). Representa seis estancias del barrio (`tienda`, `almacen`, `obrador`, `plaza`, `bar` y `despacho`) con puntos interactivos directamente sobre cada ilustración (personas, objetos y puertas entre salas), atajos directos de estancia (`1–6`), etiquetas vivas sobre la escena (precio de la pera, estado de detección del escáner y la pared evolutiva de 7 hojas pintada en el propio obrador), presencia condicional del elenco completo (aprendiz, Lara, Mara, Vera, Alba, Arturo, Sam, Nico, Javi, Tere, Dani, doña Carmen e Irene), la pared evolutiva del obrador pintada solo desde logros reales en SQLite (con recuerdos en escena) y enlaces bidireccionales con las 117 misiones de T1–T6.

## Mapa de carpetas

```
apps/
  classroom/src/        Interfaz del escritorio
    App.tsx               Navegación en cajón («Menú y expedientes»), entrada directa en `/` («La tienda y el barrio») y atajo «← Barrio» / «← Volver al barrio»
    ShopPreview.tsx       Escenas ilustradas punto-a-punto, navegación por puertas y pestañas, tablero del obrador y diálogos accesibles
    assets/               Ilustraciones locales (tienda, 5 estancias, 13 retratos con Dani e Irene, `scenes/` y `objects/`)
    world/                Lógica del barrio ilustrado (estancias y puntos interactivos, retratos y recolor del delantal, diálogos de elenco y pared, audio local)
    ActOneUnified.tsx     Caso 1 unificado del Acto I (5 hallazgos encadenados, escenas ilustradas, hilo de Alba y reacción inmediata)
    Workspace.tsx         Pantalla de expedientes del Acto II–IV de T1 con tira de acto, apoyo lateral unificado y notas compactas (delega Acto I a `ActOneUnified.tsx`)
    Coach.tsx             Apoyo opcional de Lara, viñetas dialogadas con retrato (`Scene`) y mensaje de encargo (T1)
    SeasonTwo.tsx         Pantalla común de temporada (Season) + terminal + configuración de T2
    SeasonThree.tsx       Configuración de T3
    SeasonFour.tsx        Herramienta dual del obrador (portal + terminal) y configuración de T4
    SeasonFive.tsx        Terminal de dos redes y configuración de T5
    RevisionBoard.tsx     Tablero accesible de fuentes y relaciones de T5
    SeasonSix.tsx         Mesa de guardia, elecciones, medidas y configuración de T6
    GuardiaVisor.tsx      Filtros, grupos, originales y apartado de ruido de T6
    WebLab.tsx            Navegador de práctica de T3
  storefront/src/       Interfaz de la tienda (T1): incluye `StoreInspector.tsx` (barra de dirección editable + lupa Red, cookies sin secretos y DOM) y `network-log.ts`
  shared/style.css      Hoja de estilos única de ambas interfaces
services/
  classroom-api/        API del escritorio
    server.ts             Rutas de T1, observación viva (`/api/chapters/:n/observation`), campañas, exportación, profesor
    season-two.ts         Rutas /api/season2
    season-three.ts       Rutas /api/season3
    season-four.ts        Rutas /api/season4
    season-five.ts        Rutas /api/season5
    season-six.ts         Rutas /api/season6
    season-progress.ts    Progreso de T2/T3/T4/T5/T6 al exportar, importar y archivar
    world.ts              Estado persistente del barrio (world_state) y resumen sin pistas de T1–T6 (/api/world)
  store-api/            API de la tienda (T1), con sus fallos de práctica por expediente
  scenario-runner/      Verificadores de T1 y detección viva (`observation.ts`): comprueban peticiones reales y repiten en navegador limpio
  terminal/             Motor de T2
    shell.ts              Intérprete de órdenes sobre archivos en memoria
    network.ts            Red simulada: nmap, curl, ssh, ftp, smbclient…
    worlds.ts             Las máquinas y redes de cada nivel
  portal/portal.ts      Motor de T3: el portal de bares y su base de datos
  obrador/              Motor de T4: portal + obrador + servidor de fotos compartiendo estado en memoria
    lab.ts                Modelo causal, permisos, reloj, arreglos y comprobación por efecto
    world.ts              Construcción determinista por partida de máquinas y secretos
    catalogue.ts          Catálogo local de avisos de práctica (`UG-AVISO-…`)
  revision/            Motor de T5: dos redes, túneles y prueba mínima
    world.ts              Datos deterministas por partida
    lab.ts                Intérprete acotado, alcance, permisos y relaciones
    evidence.ts           Relaciones correctas solo en servidor; fuentes en contenido
  guardia/              Motor de T6: tráfico, visor, medidas y continuidad
    world.ts              Pedidos, orígenes, claves, copias y ritmos de partida
    traffic.ts            Sucesos deterministas por fuente y reloj
    lab.ts                Filtros, permisos, firmas, resúmenes, recuperación y reglas
shared/                 Tipos y utilidades comunes
content/es/             TODO el texto del juego (ver abajo)
scripts/                Lanzador, validador de contenido, preparación de datos
tests/
  scenario-validation/  Pruebas de integración (node:test)
  learning-flows/       Recorridos en Chromium (Playwright)
  design/               Coherencia del canon y de la documentación (Python)
```

## El contenido

El texto está separado del código. Para cambiar la historia casi nunca hay que tocar TypeScript.

```
content/es/
  campaign/             Canon compartido
    season.json           Manifiesto de T1 (20 expedientes)
    acts.json             Actos del catálogo original
    fixtures.json         Cuentas, pedidos 203/204/205, productos, cupón
    timeline.json         Cronología del Día 0 (material de profesor)
    act-scenes.json       Cierre de cada acto de T1 (incluye la escena de Arturo en «aside»)
    season-ending.json    Final de T1
    original-titles.json  Títulos del catálogo original de 50 (lo usa una prueba)
  chapters/             T1: chapter-01..20.json y sus cuatro pistas. Del 21 al 50, archivo sin implementar
  classroom/            T1: guía (coach.json), reglas (chapter-runtime.json), campos de evidencia
  instructor/           T1: soluciones y rúbrica. Nunca viajan al jugador sin pedirlas
  glossary/             Glosario
  season-2/             act-1..4.json y curiosities.json
  season-3/             act-1..4.json y curiosities.json
  season-4/             act-1..5.json, curiosities.json e interface.json
  season-5/             act-1..4.json, curiosities.json, interface.json, runtime.json y documents.json
  season-6/             act-1..5.json, curiosities.json, interface.json, runtime.json y documents.json
```

## Cómo funciona cada temporada por dentro

### T1 · peticiones reales
1. El jugador **prepara** un expediente: la API crea una ejecución (`runId`) con su copia de la tienda.
2. Abre la tienda con un enlace de un solo uso y trabaja con su navegador.
3. Al enviar la evidencia, un **verificador** (`scenario-runner/act-*.ts`, elegido por `registry.ts`) comprueba los eventos reales de esa ejecución: quién pidió qué y qué respondió el servidor.
4. Si hay arreglo, se repite en una copia corregida con un **Chromium aparte y limpio**.

Reglas de cada expediente en `content/es/classroom/chapter-runtime.json` (verificador, campos, cuentas, plantillas). No repartas esas decisiones en condicionales de React.

### T2 · terminal y red simuladas
- `shell.ts` interpreta órdenes sobre un sistema de archivos en memoria. Es de **solo lectura** (salvo descargar con `get`), respeta permisos de dueño, grupo y los demás, y rechaza `;`, `&&`, redirecciones y `$( )`. Tras el mensaje de error corriente añade una línea «Pista:» en los tropiezos de principiante (mayúsculas, espacio que falta, nombre de archivo usado como orden, una tecla bailada, nombre sin extensión). La pista explica la regla y remite a `ls` y a Tab: nunca escribe el nombre que falta, no insinúa archivos ocultos ni carpetas que no se pueden listar y solo sugiere órdenes disponibles en ese nivel.
- `network.ts` añade procesos, puertos y una red de varias máquinas. `nmap`, `curl`, `nc`, `ping`, `ssh`, `ftp` y `smbclient` consultan datos; **ninguno abre una conexión real**.
- `worlds.ts` construye la máquina o la red de cada nivel a partir de una semilla por partida: cambian direcciones, puertos, nombres y contraseñas.
- La sesión (máquina actual, carpeta, pregunta pendiente, conexión FTP/SMB, descargas y observaciones) se guarda en `local_season_runtime`. `local-runtime.ts` serializa únicamente el modelo del servidor; nunca deserializa archivos importados. Cada escritura se guarda antes de responder. La caché retira solo la entrada menos reciente; un GET no reinicia nada.
- T2-1–7 y 9–16 contrastan campos estructurados con datos observados de la copia: ruta, precio, material, cobros, permisos, proceso, servicio o red. `readFile` registra lecturas reales del modelo y `curl`/`nc` registran respuestas conseguidas. Se aceptan rutas absolutas, relativas y herramientas alternativas. Un barrido de claves no resuelve el contraste. T2-18–22 se cierran por acceso y lectura; 8 y 17 conservan la entrega del token o número de serie como niveles de wargame.

### T3 · portal con base de datos real
- `portal.ts` es un objeto que recibe una petición como dato y devuelve una respuesta como dato. **No escucha en ningún puerto.**
- Cada partida y nivel tiene su SQLite **en memoria**. Las consultas vulnerables se ejecutan de verdad y los errores son los del motor.
- Protecciones: base en solo lectura tras sembrarla, una sola sentencia por consulta, textos de hasta 300 caracteres, y se rechazan `ATTACH`, `PRAGMA` y recursión.
- `WebLab.tsx` pinta el HTML del portal **sin ejecutarlo**: lo reconstruye con una lista de etiquetas permitidas. Es obligatorio por la política de seguridad de contenido del escritorio, que no admite scripts en línea.
- `snapshot/restore` conserva usuarios de SQLite, sesiones, cesta, tokens, reservas, subidas y comprobaciones. La API guarda también las cookies y las peticiones ya observadas del navegador de práctica, bajo la campaña y generación; nunca las importa de una copia histórica.
- Cada nivel de T3 registra una prueba de su propiedad: filas privadas obtenidas, identidad, pedido anómalo, acceso a archivo o contenido entregado. El arreglo cambia las consultas, permisos o reglas del portal. Se vuelve a probar el abuso y el uso normal; cambiar de opción invalida ambas pruebas. No se completa por pegar códigos ni por elegir una opción.
- Los parches alternativos modelan una restricción excesiva de la función o un cambio cosmético sin corrección. Se pueden deshacer. La subida sigue siendo una representación textual acotada, no un validador de imágenes real.
- La «condición de carrera» es un modelo determinista: en un envío simultáneo se comprueban todas las peticiones antes de descontar ninguna.

### Pantalla y progreso comunes de T2 a T6
- `Season` (en `SeasonTwo.tsx`) es la pantalla compartida: actos, niveles, encargo, concepto, ayudas, clave o comprobación por efecto, cuaderno, cierre y curiosidades. Cada temporada aporta una **configuración** y su **herramienta**.
- T2 combina contraste de datos, dos niveles de wargame y resolución por acceso. T3–T6 se completan por pruebas del escenario (`proof` y, donde hay arreglo, `patched`, `blocked`, `legitimate`). Los logros anteriores siguen válidos como historial.
- Progreso en una tabla propia por temporada (`season_two`, `season_three`, `season_four`, `season_five`, `season_six`, más `season_four_runtime`, `season_five_runtime` y `season_six_runtime` para el estado del escenario). El nivel 0 guarda las curiosidades. T2/T3 guardan el modelo local en `local_season_runtime`, fuera de las exportaciones.

### T5 · dos redes y tablero de evidencias
- `RevisionLab` comparte el contrato de efectos de T4 y conserva puesto, usuario, túneles, pruebas y elecciones en `season_five_runtime`. Cada partida tiene dos subredes; desde trastienda no hay ruta al despacho. Un túnel lleva un puerto local a un servicio por el obrador. El cierre se prueba sobre el mismo túnel.
- El nivel 10 usa otra copia de evaluación y sus propias credenciales. Hay dos variantes de entrada web y dos de lectura privilegiada; el modelo reconoce sus efectos, no ejecuta órdenes arbitrarias ni pretende ser Linux completo.
- `content/es/season-5/` contiene actos, cierres, cuatro voces, interfaz, mensajes del modelo, curiosidades y documentos históricos. Los documentos de nivel 15 no se habilitan en 12. Las relaciones correctas de `evidence.ts` nunca se importan a React ni se incluyen en las respuestas.
- El tablero se resuelve con elecciones verificadas: inventario, descarte de hilos, procedencia, conversión y orden de horas, grupos independientes, contraste documental y conclusiones. Ninguna nota redactada puntúa. El nivel 16 exige elegir medidas y repetir por separado la prueba de abuso y el trabajo normal.
- Los niveles 6–8 aplican un cambio de permisos; elegirlo no basta: hay que volver a intentar la lectura o sesión indebida y usar el servicio legítimo. El nivel 11 detiene la copia antes de mostrar datos de terceros si se supera el alcance.

### T6 · guardia con la tienda abierta
- `GuardiaLab` genera tráfico determinista de actividad legítima, ruido e intentos conocidos. `traffic.ts` conserva el reloj de cada fuente; el visor normaliza la presentación, sin reescribir el original. No hay reloj de pared ni conexiones de red.
- La API solo ofrece sucesos abiertos como fuentes para las relaciones. Comprueba filtros, originales y elecciones con datos de la partida; nunca evalúa notas libres. El cuaderno es opcional.
- Las medidas son reversibles y modifican permisos, aceptación de mensajes, datos recuperados o detección. Cambiarlas invalida las dos pruebas anteriores. Se comprueban lo indebido y el trabajo legítimo por separado. Las luces reflejan el modelo causal, no peticiones a la tienda real de T1.
- Se calcula HMAC para autenticar avisos y SHA-256 completo para comparar copias. Repetición y antigüedad se comprueban aparte de la firma. El nivel 18 muestra los precios actuales y las filas de pedidos conservadas: dueño, importe y estado.
- La regla de detección se evalúa sobre ventanas del tráfico de tres días; sus agrupaciones y umbrales producen falsas alarmas u omisiones comprobables. En el final se aceptan dos decisiones sobre Dani, con responsables y consecuencias distintas para el mantenimiento.
- `season_six_runtime` guarda filtros, originales abiertos, respuestas, medidas, envíos de prueba y última observación. Las soluciones y documentos de atribución del final permanecen en servidor hasta el nivel correspondiente.

## Datos guardados

- **Dónde:** fuera del proyecto. En macOS, `~/Library/Application Support/Ultima Gota`; en Windows, `%LOCALAPPDATA%/Ultima Gota`; en Linux, `~/.local/share/ultima-gota`. `UG_DATA_HOME` lo cambia.
- **Qué:** `classroom/progress.sqlite` (campañas, notas, evidencias, temporadas), `store/store.sqlite` (copias de la tienda) y `service.key` (clave local entre servicios).
- **Exportación:** formato `ug-progress/1`. Incluye T1 y, en `seasons`, el progreso de T2, T3, T4, T5 y T6. Importar crea una **copia histórica** con otro identificador: conserva lo cerrado y el cuaderno, pero sus claves son nuevas.
- **Copias automáticas:** el documento interno `snapshotVersion:2` captura las cinco tablas de temporadas junto a T1, incluidas las temporadas vacías. Restaurar crea historial con escenarios nuevos. En copias antiguas sin temporadas se conserva el historial disponible de su campaña y generación de origen, solo si pertenece al mismo propietario; el aviso explica que puede ser posterior. Si falta el origen, se dice que no es reconstruible.
- **Observaciones importadas:** identificadores de hasta 80 caracteres con letras, cifras, puntos y guiones; hasta 200 observaciones, sin objetos ni ejecución. No se transforman en pruebas del escenario nuevo. Las notas de T1 conservan fecha y procedencia al importar.
- **Regla:** el formato crece, no se sustituye. No borres ni reinicies partidas para que encaje un cambio.

## Invariantes de seguridad

- Nada se conecta a Internet ni lee archivos del equipo. Las «máquinas», el «portal» y sus «archivos» son datos en memoria.
- Las soluciones y la cronología completa no van en la respuesta inicial al jugador.
- Las API rechazan peticiones con un `Host` no autorizado y exigen origen y token en las escrituras.
- El marco de práctica de T1 (expedientes 17–20) usa un origen aislado y su propia política; no la debilites.
- El modo profesor requiere un código local, caduca a los quince minutos y no altera el progreso del alumno.

## Decisiones técnicas heredadas del plan original

Se tomaron al diseñar los 50 expedientes antiguos. Cada una indica si está **hecha** o si es **guía histórica adoptada en T4–T6**.

- **Hay un tercer origen preparado (hecho).** `config/topology.json` declara un origen auxiliar, `127.0.0.1:4312`: mismo nombre de máquina que la tienda y otro puerto. Comparte sus cookies y es otro origen, que es justo lo que hace falta para enseñar peticiones entre sitios con un navegador de verdad.
- **Las correcciones se acumulan y los ataques posteriores van sobre copias etiquetadas (hecho en T1).** Nunca se deshace un parche para que la historia continúe.
- **Los ejercicios de archivos usan un árbol en memoria** y nunca pasan lo que escribe el jugador a una lectura del disco. T3 y la escritura acotada de T4 lo cumplen (hecho).
- **Una petición hecha por el servidor (T4-04) solo puede ir a destinos fijos del escenario (hecho en T4).** Uno es indebido según la regla del negocio y aun así está dentro del laboratorio. Sin direcciones externas, sin redirecciones y sin resolver nombres.
- **Cada escenario tiene su propio reloj (hecho en T4).** Los niveles que piden «adelantar la hora» (T4-14) mueven ese reloj dentro de `ObradorLab`, nunca el del sistema ni el de la historia.
- **Las escrituras de una misma partida se atienden de una en una hasta terminar**, no hasta que el navegador cierre la conexión. Evita que una respuesta cancelada pise una nota posterior.

**Decisión adoptada para T4, Acto I.** Las misiones 02 y 03 (leer desde otro origen, petición forzada) se construyeron como modelo causal dentro del portal de práctica de `Obrador` (`SeasonFour.tsx` + `services/obrador/lab.ts`), sin ejecutar JavaScript del portal ni usar el puerto auxiliar `4312`. Permite cambiar el origen y el envío de sesión desde la misma pantalla compartida con la terminal, coherente con la Temporada 3. El origen auxiliar de `config/topology.json` permanece disponible por si una temporada futura lo requiere.

## Reglas de interfaz

Son la norma para cualquier pantalla. En el código están el foco visible, el enlace de salto, el texto ampliado y `prefers-reduced-motion`; las comprobaciones automáticas cubren muestras de T1–T6 (ver [ESTADO.md](ESTADO.md)).

- Foco visible de 3 px en todo lo que se puede pulsar, y enlace de salto al contenido.
- Ningún estado se distingue solo por el color: siempre lleva texto.
- Todo se puede hacer con teclado. Los diálogos devuelven el foco al control que los abrió.
- Las animaciones respetan `prefers-reduced-motion`. Las misiones no requieren audio; la vista del barrio dispone de sonido local silenciable.
- El tamaño de texto ampliado se recuerda.
- Las ayudas se despliegan en su sitio, sin tapar la herramienta.

**Escenas a varias voces, pistas humanas y reacción inmediata.** Si `narrativeEntry` o `closingMessage` tienen varias líneas con formato `Nombre (gesto opcional): frase`, `Scene` en `apps/classroom/src/Coach.tsx` las pinta como viñetas dialogadas con retrato de 44 px y diferenciación visual por hablante. Las ayudas de T1 (`hint-1..4.json`) y del Acto I de T2 (`act-1.json`) se sirven como objetos `{ who, text }` con retrato del hablante. Además, `content.ts` entrega `closingMessage` en cuanto se acredita la prueba técnica (y el repaso/corrección si existen), antes de pedir la pregunta de comprensión; en el Acto I (`ActOneUnified.tsx`), Actos II–IV (`Workspace.tsx`) y los expedientes `autoDetect` (`1, 7, 9, 11, 12, 15`), `/api/chapters/:n/observation` mantiene vivo el estado en tienda con notas personales plegadas opcionales y tira de cinco casos del acto activo. En la tienda de práctica, `StoreInspector.tsx` y `StoreCoach.tsx` ofrecen barra de dirección editable, lupa didáctica (`Red` con JS/JSON y copia de URL, `Sesión y cookies` vía `/api/lab/cookies` sin exponer tokens secretos, y comparación `Pantalla vs Servidor`), orientación contextual también en el Acto II (06–10) y enlace de retorno al equipo.

## Cómo añadir cosas

### Un nivel a T2 o T3
1. **Motor:** añade el escenario en `worlds.ts` (T2) o el comportamiento en `portal.ts` (T3). La condición de prueba debe corresponder a una propiedad observada, sin depender de una orden literal ni de una bandera. Usa la semilla para variar datos y añade señuelos si hay que comparar.
2. **Contenido:** añade el nivel al `act-N.json` que toque, siguiendo [DISENO-DE-EJERCICIOS.md](DISENO-DE-EJERCICIOS.md).
3. **Prueba:** añade su resolución a `season-two-network.test.ts` o `season-three.test.ts`. Debe resolverlo leyendo solo lo que ve un jugador.
4. Incluye reanudación, intento insuficiente, método alternativo y pruebas de abuso/uso legítimo cuando haya arreglo. Ajusta los contadores (`LEVELS`, `PORTAL_LEVELS`, textos de la barra lateral en `App.tsx`) y la tabla de [TEMPORADAS.md](TEMPORADAS.md).

### Una temporada nueva
1. **Motor** en `services/<nombre>/`, puro y en memoria, con una función que construya el escenario a partir de nivel, clave y semilla.
2. **API** en `services/classroom-api/season-<n>.ts`, copiando la forma de `season-three.ts`: vista general, nivel, acción, ayuda, clave, curiosidades. Regístrala en `server.ts` y añade su tabla a `season-progress.ts`.
3. **Contenido** en `content/es/season-<n>/`.
4. **Interfaz:** un componente con la herramienta y un archivo de configuración como `SeasonThree.tsx`. Añade la vista, la ruta y el menú en `App.tsx`, y la ruta en `server.ts`.
5. **Validación:** amplía `scripts/check-student-content.ts`.
6. **Empaquetado:** si creas una carpeta en `services/`, añádela al `Dockerfile` y a la lista de `tests/scenario-validation/packaging.test.ts`.
7. **Pruebas:** integración (cada nivel resuelto en varias partidas, el uso normal no da la clave, variación) y un tramo en `tests/learning-flows/seasons.ts`.

### Un personaje o una escena
Solo contenido: `brief`, `hints`, `closing` y `actEnding.scene` en T2/T3; `act-scenes.json` en T1. Si deja un rastro comprobable, ponlo también en el motor y fíjalo con una prueba.

## Comandos

| Comando | Qué hace | Duración aprox. |
|---|---|---|
| `npm run jugar` | Prepara lo que falte, compila y abre el juego | — |
| `npm run typecheck` | Tipos | segundos |
| `npm run check:content` | Revisa el contenido de las seis temporadas | segundos |
| `npm run build` | `check:content` + compilar ambas interfaces | segundos |
| `npm run test:integration` | Toda la integración | ~2 min |
| `npm run test:barrio` | Recorrido del barrio ilustrado sin motor gráfico (escritorio, móvil 375 px, SQLite, `axe-core`) | ~10 s |
| `npm run test:browser:all` | Los 20 expedientes de T1 en Chromium | ~3 min |
| `npm run test:seasons` | Pantallas de T2, T3, T4, T5 y T6 en Chromium | ~1 min |
| `npm run test:experience` · `test:revision` · `test:professor` · `test:consolidation` · `test:performance` | Recorridos específicos de T1 | ~1 min cada uno |
| `npm run test:design` | Coherencia del canon y enlaces de la documentación | segundos |

Los recorridos de navegador usan la versión compilada: **ejecuta `npm run build` antes**. Todas las pruebas usan bases temporales y no tocan la partida del jugador.

## Trampas conocidas del entorno

- **iCloud.** Si el proyecto está en una carpeta sincronizada con «optimizar almacenamiento», los archivos desalojados cuelgan `tsx`, `vite` y `npm` sin mensaje. Hay que descargarlos antes (leerlos con `cat` los materializa).
- **`tsx` y Playwright.** Una función con nombre dentro de `page.evaluate` falla con «`__name` is not defined». Pasa el código como texto.
- **Node.** Requiere Node.js 24 o posterior. La batería registrada en `ESTADO.md` se ejecutó con Node 22.23.2, antes de elevar el requisito. `node:sqlite` avisa de que es experimental.
- **Chromium.** Los recorridos y los verificadores de T1 lo necesitan (`npx playwright install chromium`).
- **Puertos.** Si 4310 o 4311 están ocupados por otra copia, el lanzador se detiene y lo dice.
- **Docker.** `npm run prepare:docker` crea las claves y `docker compose up --build` arranca el juego en `http://localhost:4310`. El aula y la tienda están en una red sin salida a internet; como Docker no publica puertos ahí, el servicio `puerta` (`config/docker/puerta.mjs`) los reenvía.
- **Para probar sin tocar la partida real:** arranca el juego con `UG_DATA_HOME` apuntando a una carpeta aparte, por ejemplo `UG_DATA_HOME=/tmp/ug-prueba npm start`.

## Continuidad de interfaz y observación docente

El contexto `SeasonIdentity` transmite alias y glosario a T2–T6. El cuaderno global consulta `/api/notebook/seasons`: páginas con temporada, nivel, procedencia histórica y enlace para editar las tres notas opcionales. La pared solo muestra hojas obtenidas (mapa tras T2-17, norma al terminar T3, comprobaciones tras T4-18, revisión al terminar T5 y cierre de T6).

En T1, las casillas comunes de aula y tienda se sincronizan mediante mensajes entre sus ventanas, con origen y ejecución comprobados. Son recordatorios manuales, nunca pruebas de resolución. Se conservan los dos orígenes y sus cookies. La consulta integrada de peticiones muestra solo datos registrados en la ejecución propia; para el cuerpo íntegro se conserva Red. No sirve cuerpos sensibles ni secretos.

El registro docente usa la columna aditiva `study_events.season` (1 en eventos antiguos). Con consentimiento registra nivel, tipo de acción, estado HTTP, duración de respuesta y atasco explícito de T2–T6; nunca la línea de terminal, las credenciales, los cuerpos ni pulsaciones. La mesa y las exportaciones muestran las temporadas. Las rúbricas de evidencia de T1 se mantienen; completar o intentar no valora comprensión. No hay avisos de atasco por tiempo de lectura.
