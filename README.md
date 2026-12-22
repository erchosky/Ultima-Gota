# Última Gota

**Aprende ciberseguridad como aprendiz en una tienda de zumos de barrio.**

![La tienda de Última Gota con sus personajes y objetos para investigar](docs/capturas/tienda.webp)

| Estado | Dónde funciona | Hecho con |
| --- | --- | --- |
| 👉🏼👈🏻 A medias | Navegador, en local con Node.js 24 | React, TypeScript y Vite |

Quería plantear el aprendizaje de ciberseguridad como si fuera un juego con una historia, en vez de soltarte un montón de comandos que no sabes ni para qué sirven. Aquí empiezas como aprendiz en una tienda de zumos de barrio y te van llegando problemas que tienes que investigar.

Hay temporadas con retos de web, terminal, redes e investigación de incidentes. Haces el ejercicio, ves qué ha pasado y después te toca entender cómo se arregla.

No hace falta saber nada. No se instala ninguna máquina virtual, no hay cuentas externas y no cuesta dinero: todo ocurre en tu ordenador, con datos inventados.

[Así se ve](#así-se-ve) · [Qué puedes hacer](#qué-puedes-hacer) · [Por dónde empezaría](#por-dónde-empezaría) · [Cómo arrancarlo](#cómo-arrancarlo) · [Aviso](#aviso) · [Para quien continúe el proyecto](#para-quien-continúe-el-proyecto)

## Así se ve

**Primer día en la tienda**

![Lara te recibe en tu primer turno](docs/capturas/bienvenida.webp)

**Temporada 2, en la terminal**

![Terminal de práctica con órdenes y ayuda paso a paso](docs/capturas/terminal.webp)

**Temporada 3, el portal**

![Encargo de Tere sobre el buscador del portal](docs/capturas/portal.webp)

**En el móvil**

<img src="docs/capturas/movil.webp" alt="La tienda en un móvil" width="300">

*Capturas de una partida nueva en local.*

## Qué puedes hacer

- **Temporada 1 · La primera revisión.** Una clienta ha visto un pedido que no era suyo. 20 expedientes para aprender a mirar una web por dentro con tu navegador.
- **Temporada 2 · Fuera del navegador.** El ordenador del almacén no responde. 22 niveles en una terminal: archivos, procesos, redes y puertas que se abren sin llave.
- **Temporada 3 · La campaña de cajas.** Un bar quiere pedir por Internet. 17 niveles sobre un portal recién hecho, antes de que lo estrene alguien con peores intenciones.
- **Temporada 4 · La puerta del obrador.** Qué pasa cuando un fallo de la web llega a la máquina que hay detrás. 20 niveles donde el portal y la terminal comparten escenario, y cada arreglo se vuelve a comprobar.
- **Temporada 5 · El fin de semana de revisión.** 16 niveles con dos redes, túneles y un tablero de evidencias para investigar qué pasó el Día 0.

- **Temporada 6 · El lunes de guardia.** 22 niveles para detectar, contener y recuperar con la tienda abierta. Visor de sucesos, medidas reversibles y doble comprobación.

En cada caso haces algo, ves qué pasa y entiendes por qué. Después te pones del otro lado y eliges cómo se arregla.

## Por dónde empezaría

Yo abriría la primera temporada y leería el encargo de la tienda antes de tocar nada. Cada expediente tiene su contexto. Lo que quiero que te lleves al terminar es poder explicar qué ha pasado, cómo lo has detectado y qué corregirías para que no vuelva a ocurrir.

## Cómo arrancarlo

Necesitas Node.js 24 LTS o posterior. Desde esta carpeta:

```sh
npm run jugar
```

También puedes abrir **Iniciar Ultima Gota.command** (macOS) o **Iniciar Ultima Gota.bat** (Windows). La primera vez descarga lo necesario, así que hace falta Internet. Después se abre el juego en **http://localhost:4310**.

[Cómo se juega y cómo se guarda la partida](JUGAR.md)

## Aviso

Las técnicas que se practican aquí solo deben usarse en sistemas propios o con permiso de su dueño. El laboratorio contiene fallos preparados a propósito: no lo publiques en Internet.

## Para quien continúe el proyecto

Empieza por [AGENTS.md](AGENTS.md). El resto de la documentación está en `docs/`:
[historia](docs/HISTORIA.md) · [personajes](docs/PERSONAJES.md) · [diseño de ejercicios](docs/DISENO-DE-EJERCICIOS.md) · [temporadas](docs/TEMPORADAS.md) · [arquitectura](docs/ARQUITECTURA.md) · [estado](docs/ESTADO.md)
