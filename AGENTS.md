# Última Gota · guía para cualquier IA que continúe el proyecto

Lee este archivo entero antes de tocar nada. Es la puerta de entrada y manda sobre cualquier documento antiguo que encuentres.

## Qué es

**Última Gota** es un juego narrativo en español para aprender ciberseguridad desde cero. Se juega en el propio ordenador, sin servidores de pago, sin máquinas virtuales y sin cuentas externas.

El jugador es el aprendiz de una pequeña tienda de zumos de barrio. Cada ejercicio es un encargo de alguien de la tienda con un problema corriente: un precio que no cuadra, una clienta que ve el pedido de otro, un ordenador que va lento, un cupón que se usa de más. Para resolverlo, el jugador **hace** cosas en una web, una terminal o un portal de práctica, y al hacerlas aprende una técnica real.

**Inspiraciones:** OWASP Juice Shop (una tienda vulnerable con retos ocultos), los wargames de OverTheWire como Bandit (niveles cortos que se abren con una clave), TryHackMe y Hack The Box (progresión por salas y máquinas). Lo propio de Última Gota es la historia, el español y que nada es un reto abstracto: todo le pasa a alguien.

## Lo que quiere el autor (no negociable)

1. **Que el jugador se enganche y coja cariño a los personajes.** Gente realista, con vida propia, que recuerda, aprende, discrepa y tiene días normales.
2. **Que aprenda haciendo, no copiando y pegando.** Tiene que saber qué hace, por qué funciona y cuándo le serviría volver a hacerlo fuera del juego.
3. **Problemas del día a día.** Casi ningún caso es un ataque: son despistes, prisas y soluciones provisionales, como en un negocio de verdad.
4. **Un antagonista al que se odie con gusto**, Arturo («Arturito»), y **un ex compañero suyo, Dani, del que nadie sepa de qué lado está**.
5. **Accesible para quien no sabe nada:** se explica cada herramienta antes de exigirla y la ayuda nunca penaliza.
6. **Los dos lados:** el jugador ataca (equipo rojo) y también arregla y defiende (equipo azul).
7. **Coste cero y todo local.**

Si una decisión tuya contradice uno de estos puntos, es la decisión la que está mal.

## El enfoque, en corto

- **Cada misión es un problema de alguien.** No «haz una inyección SQL»: «Tere busca un zumo con apóstrofo y la web se rompe; averigua por qué». La técnica es el medio, y su nombre llega al final.
- **El jugador siempre sabe qué tiene que resolver.** Se lo dice el encargo, con la voz de un personaje, y una frase de misión.
- **Se aprende haciendo.** Hay que tocar algo, ver qué pasa y decidir. Nada se completa copiando una respuesta ni redactando un texto.
- **La dificultad sube poco a poco:** menos guía, más pasos, más decisiones. Nunca escondiendo información.
- **Ocho estilos de misión**, tomados de las inspiraciones: sala guiada (TryHackMe), nivel de wargame (OverTheWire), hallazgo de tienda (Juice Shop), máquina sin guion (Hack The Box) y cuatro propios (repaso, investigación, guardia y decisión). Están definidos en `docs/DISENO-DE-EJERCICIOS.md`.
- **Cada misión termina con una persona**, no con un «¡correcto!».
- **Primero se diseña, después se programa.** El diseño de las seis temporadas está completo en `docs/`. T1–T6 están construidas; sus fichas describen lo que existe.

## Qué leer y en qué orden

| Archivo | Para qué |
|---|---|
| `AGENTS.md` (este) | Misión, reglas y mapa |
| [docs/HISTORIA.md](docs/HISTORIA.md) | El mundo, el tono, el canon que no se rompe y el arco de las seis temporadas |
| [docs/PERSONAJES.md](docs/PERSONAJES.md) | Todo el elenco, con la verdad interna de Arturo y Dani |
| [docs/DISENO-DE-EJERCICIOS.md](docs/DISENO-DE-EJERCICIOS.md) | Cómo se diseña y se escribe un ejercicio que enseñe de verdad |
| [docs/TEMPORADAS.md](docs/TEMPORADAS.md) | Índice de las seis temporadas, curva de dificultad, dónde empieza el camino hacia una certificación de iniciación y dónde el equipo azul |
| [docs/temporadas/](docs/temporadas/T1-la-primera-revision.md) | **Una ficha por temporada, misión a misión:** quién lo pide, qué tiene que resolver el jugador, cómo se resuelve, cómo se comprueba y cómo acaba. T1–[T6](docs/temporadas/T6-el-lunes-de-guardia.md) describen lo que existe |
| [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) | Código, motores, contratos, pruebas y cómo añadir contenido |
| [docs/ESTADO.md](docs/ESTADO.md) | Qué funciona hoy, qué se ha verificado y qué queda pendiente |
| [docs/PRUEBA-CON-PRINCIPIANTES.md](docs/PRUEBA-CON-PRINCIPIANTES.md) | Protocolo para probarlo con personas reales |
| [README.md](README.md) y [JUGAR.md](JUGAR.md) | Presentación y guía para quien juega |

No hay más documentación vigente. Los capítulos 21–50 de `content/es/chapters/` son **archivo histórico** de un plan antiguo de 50 capítulos: no son trabajo pendiente, y siguen en el código solo porque varias pruebas y el glosario dependen de ellos (detalle en `docs/ESTADO.md`). Lo retirado (documentos y PDF anteriores) está comprimido en `output/documentacion-anterior/` y no hace falta leerlo: lo que valía de ahí ya está incorporado a los documentos de la tabla. `reports/` es salida de las pruebas, no documentación.

Las fichas de `docs/temporadas/` contienen soluciones. Son material de autor: no se copian a `content/` ni se sirven desde el juego.

## Estado en una línea

Hay **seis temporadas jugables (117 misiones)**: T1, 20 expedientes en la web de la tienda; T2, 22 niveles de terminal y red; T3, 17 niveles sobre un portal; T4, 20 niveles en el obrador; T5, 16 niveles con dos redes, túneles y tablero de evidencias; T6, 22 niveles de equipo azul con visor de turno, medidas y recuperación. Detalle y límites de verificación en `docs/ESTADO.md`.

**El recorrido previsto:** T1 es el curso cero. El camino hacia una certificación de iniciación en pruebas de intrusión **empieza en T2** y sigue hasta T5. **T6 es equipo azul.**

## Reglas de trabajo

**Antes de escribir**
- Comprueba en el código lo que afirma la documentación. Si no coinciden, manda el código y se corrige el documento.
- Para cualquier línea de un personaje, lee su ficha. Para Arturo y Dani, además, su verdad interna.

**Sobre los ejercicios**
- Cada ejercicio nace de una necesidad de una persona y termina con una consecuencia para esa persona.
- El jugador completa haciendo algo que el sistema puede comprobar. Nunca por escribir una frase que el programa «acepta».
- No hay botones que resuelvan el caso, ni comprobaciones relajadas para que pase una prueba.
- Las soluciones no viajan al jugador en la carga inicial. Las ayudas se piden.
- Los datos cambian por partida (direcciones, nombres, claves) para que la solución de otra persona no sirva.
- Todo fallo que se enseña tiene su arreglo, y el arreglo conserva el uso legítimo.

**Sobre la historia**
- Separa siempre cuatro cosas: lo que el jugador ha probado ahora, lo que dice un registro antiguo, lo que es una hipótesis y lo que no se sabe.
- No conviertas a nadie en culpable sin una prueba que el jugador pueda encontrar.
- Arturo no es responsable de todo. Las tres causas (despiste, decisión técnica apresurada, conducta interesada) no se mezclan.
- No nombres certificaciones (eJPT u otras) dentro del juego. La correspondencia es interna.

**Sobre el código**
- Todo es local y ficticio. Nada abre conexiones a Internet ni toca archivos del equipo del jugador.
- No se rompe el progreso guardado: las tablas y formatos crecen, no se sustituyen.
- No añadas servicios externos, cuentas reales ni una API de IA para narrar.
- Ejecuta las pruebas que correspondan al cambio y di con exactitud qué pasó. No presentes informes antiguos como verificación nueva.

**Sobre la documentación**
- Solo existen los archivos de la tabla de arriba. No crees informes de sesión, auditorías ni diarios: actualiza el documento que corresponda.
- `docs/ESTADO.md` describe el presente. No es un historial: se reescribe, no se le añaden capítulos.
- Marca siempre qué es **hecho**, qué es **propuesta** y qué es **pendiente**.

## Cómo seguir desde aquí

1. Lee `docs/ESTADO.md` para saber dónde está el proyecto.
2. Las seis temporadas están construidas. Lo siguiente es **probar con principiantes** según `docs/PRUEBA-CON-PRINCIPIANTES.md` y corregir a partir de lo observado. Si se amplía una temporada, se entrega motor, historia, resolución automática de cada nivel y documentación.
3. Sigue la receta de «Cómo añadir una temporada» en `docs/ARQUITECTURA.md` y la lista de comprobación de `docs/DISENO-DE-EJERCICIOS.md`.
4. Al terminar, actualiza la ficha de esa temporada (quita el aviso de «propuesta» y ajusta lo que haya cambiado al construirla), `docs/TEMPORADAS.md`, `docs/PERSONAJES.md` (si alguien ha cambiado) y `docs/ESTADO.md`.
5. Si al construir te apartas del diseño, **cambia el diseño y di por qué**. La ficha debe describir siempre lo que hay.

## Arranque rápido

```sh
npm run jugar          # prepara, compila y abre el juego en http://localhost:4310
npm run typecheck
npm run build          # incluye check:content
npm run test:integration
npm run test:browser:all
npm run test:seasons
```

Lista completa de comandos y trampas conocidas del entorno en `docs/ARQUITECTURA.md`.
