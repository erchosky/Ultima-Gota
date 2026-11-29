# Temporadas · índice y progresión

Mapa de las seis temporadas: qué se juega en cada una, cómo sube la dificultad y dónde está el detalle. **Las fichas misión a misión están en [`docs/temporadas/`](temporadas/).**

## Resumen

| Temporada | Misiones | Herramienta del jugador | Lado | Estado | Ficha |
|---|---|---|---|---|---|
| **T1 · La primera revisión** | 20 expedientes, 4 actos | Su propio navegador, sobre la web de la tienda | Rojo y azul (arreglos) | **Hecha** | [T1](temporadas/T1-la-primera-revision.md) |
| **T2 · Fuera del navegador** | 22 niveles, 4 actos | Terminal dentro del juego | Rojo | **Hecha** | [T2](temporadas/T2-fuera-del-navegador.md) |
| **T3 · La campaña de cajas** | 17 niveles, 4 actos | Navegador de práctica dentro del juego | Rojo y azul (aplicar y comprobar arreglo) | **Hecha** | [T3](temporadas/T3-la-campana-de-cajas.md) |
| **T4 · La puerta del obrador** | 20 niveles, 5 actos | Navegador de práctica + terminal | Rojo y azul (aplicar arreglo) | **Hecha** | [T4](temporadas/T4-la-puerta-del-obrador.md) |
| **T5 · El fin de semana de revisión** | 16 niveles, 4 actos | Terminal con dos redes + tablero de evidencias | Rojo, e investigación | **Hecha** | [T5](temporadas/T5-el-fin-de-semana-de-revision.md) |
| **T6 · El lunes de guardia** | 22 niveles, 5 actos | Visor de turno, mesa de medidas, estado de la tienda | **Azul** | **Hecha** | [T6](temporadas/T6-el-lunes-de-guardia.md) |

**Hechas: seis temporadas y 117 misiones.**

El número de misiones no es una cuota: se añade una cuando falta un peldaño y se revisa cuando repite.

## Qué contiene cada ficha de temporada

Todas siguen el mismo esquema:

1. **De qué va:** la situación, en lenguaje de la calle.
2. **Qué sabe el jugador al entrar y al salir.**
3. **Cómo se juega** y cómo se comprueba que ha resuelto algo.
4. **Curva de dificultad** por actos.
5. **Los personajes en esa temporada**, con Arturo y Dani aparte.
6. **Cada misión**, con: quién lo pide, qué pasa, **qué tiene que resolver el jugador**, la idea nueva y su comparación cotidiana, cómo se resuelve, qué cambia entre partidas, cómo se comprueba, el arreglo y cómo acaba.
7. **Qué deja para después.**

Las fichas contienen las soluciones. Son material de autor: no se sirven desde el juego.

## El recorrido completo del jugador

Quien empieza no sabe qué es una dirección web. Quien termina ha hecho una evaluación de seguridad completa y ha defendido una tienda abierta. Este es el camino:

| | Empieza sabiendo | Termina sabiendo | Pregunta de la temporada |
|---|---|---|---|
| **T1** | Nada | Mirar una web por dentro: peticiones, respuestas, sesiones, permisos y cómo trata la página lo que recibe | ¿Qué pasó con el pedido de Alba? |
| **T2** | Nada (o T1) | Manejarse en una terminal y en una red: archivos, procesos, puertos, equipos, servicios y accesos débiles | ¿Qué hay detrás de la web? |
| **T3** | T1 y, mejor, T2 | Atacar una aplicación web: inyección, lógica de negocio, cuentas, sesiones y archivos. Y elegir el arreglo | ¿Aguanta el portal antes de abrirlo? |
| **T4** | T2 y T3 | Pasar de un fallo web a controlar la máquina: servicios internos, fallos conocidos, credenciales, subir de privilegios | ¿Se llega de la web al ordenador? |
| **T5** | Todo lo anterior | Moverse entre redes, decidir por dónde seguir, saber parar e investigar un incidente pasado | ¿Qué pasó de verdad el Día 0? |
| **T6** | Todo el lado rojo | Detectar, distinguir, contener, arreglar y recuperar sin parar el negocio | ¿Nos enteramos si alguien entra? |

## Cómo sube la dificultad

La dificultad **no** sube escondiendo información. Sube por estas cinco cosas, en este orden:

1. **Menos guía.** De pasos escritos, a pistas, a cuatro voces que no dictan, a ninguna indicación.
2. **Más pasos encadenados.** De una orden por nivel a cadenas de seis.
3. **Más decisiones.** De «haz esto» a «elige cuál de estas es».
4. **Más sitios a la vez.** De una página, a una máquina, a una red, a dos redes.
5. **Más responsabilidad.** De mirar, a atacar una copia, a arreglar, a decidir qué se para en una tienda abierta.

| Escalón | Dónde | Cómo es una misión |
|---|---|---|
| **1 · De la mano** | T1 Acto I · T2 niveles 1–3 · T6 Acto I | Una idea, pasos escritos, un solo sitio donde mirar |
| **2 · Con pistas** | T1 Actos II–III · T2 niveles 4–8 | Una idea, sin pasos; pistas de menos a más |
| **3 · Elegir** | T2 Acto II · T3 Acto I | Hay varias opciones parecidas y hay que decidir cuál |
| **4 · Encadenar** | T2 Actos III–IV · T3 Actos II–IV | Tres o cuatro pasos donde cada uno da el dato del siguiente |
| **5 · Sin guion** | Último nivel de T2, T3 y T4 | Nadie dice los pasos; se combina lo aprendido en la temporada |
| **6 · Decidir el camino** | T5 Acto III | Varias pistas, solo una lleva a algo; y hay que saber cuándo parar |
| **7 · Decidir con coste** | T6 Actos IV–V | Cada decisión tiene un efecto visible sobre la tienda |

**Cada temporada vuelve a bajar un escalón al empezar**, porque trae una herramienta nueva. T6 baja hasta el primero: saber atacar no enseña a leer registros.

## Dónde empieza el camino hacia una certificación de iniciación

La orientación interna es que las temporadas 2 a 5 cubran lo que pide una certificación de iniciación en pruebas de intrusión como el **eJPT**. **Dentro del juego no se nombra ninguna certificación** (lo vigila `npm run check:content`) y no se promete equivalencia con ningún examen.

- **T1 es el curso cero.** No pertenece al temario: es lo que hace falta para no perderse después (HTTP, cookies, peticiones).
- **El camino empieza en T2**, desde su primer nivel. Es la temporada pensada para «meter en vereda» a quien no sabe por dónde empezar: Linux, redes, descubrimiento y enumeración, con la historia como excusa.
- **T3 y T4 son el núcleo:** ataques web y, después, explotación, credenciales y subida de privilegios.
- **T5 es el examen:** varias máquinas, dos redes, sin guion.
- **T6 cambia de bando.** Ya no es ese temario: es el principio del trabajo de defensa.

| Área del temario de iniciación | Dónde se practica | Estado |
|---|---|---|
| Fundamentos de Linux y línea de órdenes | T2 Actos I y II | Hecho |
| Redes: direcciones, puertos, protocolos, nombres | T2 Acto III | Hecho |
| Descubrimiento de equipos y escaneo de puertos | T2 niveles 14 y 16; T5 nivel 5 | Hecho |
| Enumeración de servicios (web, FTP, carpetas compartidas, SSH) | T2 niveles 17–19 | Hecho |
| Credenciales por defecto y reutilizadas | T2 niveles 20–21 | Hecho |
| Fundamentos web: HTTP, cookies, sesiones | T1 | Hecho |
| Control de acceso y manipulación de peticiones | T1 Actos II–III | Hecho |
| XSS | T1 Acto IV | Hecho |
| Inyección SQL | T3 Acto I | Hecho |
| Lógica de aplicación, sesiones, recuperación de cuentas | T3 Actos II–III | Hecho |
| Lectura y subida de archivos | T3 Acto IV | Hecho |
| Peticiones entre sitios y peticiones hechas por el servidor | T4 Acto I | Hecho |
| Búsqueda y uso de fallos conocidos de una versión | T4 Acto II | Hecho |
| Ataques a contraseñas: resúmenes y diccionarios | T4 Acto III | Hecho |
| Post-explotación y subida de privilegios en Linux | T4 Acto IV | Hecho |
| Movimiento entre redes y túneles | T5 Actos I–II | Hecho |
| Evaluación completa de varias máquinas | T2 nivel 22 · T5 nivel 10 | Hecho |
| Redacción de hallazgos | T1 (5, 10, 15, 20) · T5 nivel 16 | Hecho |

**Lo que el juego no cubre y hay que decir:** herramientas concretas del mundo real con su interfaz real (marcos de explotación, proxys de interceptación), sistemas Windows y directorio activo. T2 es una simulación: enseña las ideas y la lectura de resultados, no sustituye a practicar en un sistema de verdad.

## Dónde empieza el equipo azul

El jugador defiende desde el principio, en pequeño, y en T6 es el trabajo entero.

| Temporada | Qué hace de defensa |
|---|---|
| T1 | Comprueba arreglos: lo indebido falla y lo legítimo sigue funcionando |
| T2 | Lee, al cerrar cada nivel, cómo se defiende lo que acaba de hacer |
| T3 | **Aplica y comprueba** el arreglo; observa qué dejan abierto o qué rompen los otros dos. Ataca un arreglo (nivel 5) y desmonta un parche (nivel 15) |
| T4 | **Aplica** el arreglo y vuelve a atacar |
| T5 | Investiga un incidente pasado y separa lo probado de lo supuesto |
| **T6** | **Detecta, contiene, corrige y recupera, con la tienda abierta** |

## Cómo se encadenan las temporadas

Cada final deja la pregunta que abre la siguiente. No hay saltos de «un año después».

- **T1 → T2:** la revisión ha ido bien y Mara se fía: Nico abre la trastienda.
- **T2 → T3:** Tere llama por teléfono en la última escena: quiere pedir por la web.
- **T3 → T4:** Nico pregunta: si alguien llega a la página de Mara, ¿llega al ordenador de detrás?
- **T4 → T5:** como administrador del obrador aparece una segunda red que nadie había dibujado: el cable de la gestoría.
- **T5 → T6:** Lara pregunta: si alguien está entrando ahora mismo, ¿nos enteramos?
- **T6 → fin:** el aprendiz deja de serlo. La ficha del primer día vuelve como copia de práctica, con la tienda corregida.

## Hilos que cruzan toda la saga

| Hilo | T1 | T2 | T3 | T4 | T5 | T6 |
|---|---|---|---|---|---|---|
| **El Día 0** | Se reproduce la queja de Alba | — | — | — | Se separan las tres historias; Alba recibe la explicación completa | El mensaje sin autenticar se entiende y se cierra |
| **Arturo** | Asoma en el mostrador | Lo que vendió no es lo que dijo | Mete prisa con la fecha | Aprovecha lo abierto y exagera una avería | Cuatro de cinco frases no se sostienen completas | Deja de ser necesario |
| **Dani** | — | Solo su firma | Aparece y se ofrece | Cumple, y pide de más | El rastro del dinero | Hace las dos cosas, y elige |
| **El lector de Sam** | — | El ruido y su acceso abierto | — | Llena el disco | — | Ruido conocido; se arregla el cable |
| **El mapa de la pared** | — | Nace | Se le añade la norma de Mara | Una hoja nueva | Una segunda calle | Cuatro hojas |
| **Nico y lo «provisional»** | Reconoce las prisas | Cuatro despistes | Lo «provisional» le explota | Documenta por primera vez | Pide que le revisen | Escribe la regla, y la nota de lo que no ve |
| **Sam y sus contraseñas** | — | «La de siempre» | — | La suya ya resiste | Enseña el gestor a doña Carmen | Su parte de papel es la referencia |
| **La pareja de pruebas** | Se diseña por primera vez (15) | — | Se ataca un arreglo (5 y 15) | Queda como hoja de Nico (18) | Las medidas urgentes cortan sin impedir trabajar (16) | Se ejecuta desde la mesa: la doble comprobación |

## Reglas para añadir o quitar misiones

- **Se añade** cuando una misión posterior exige algo que nadie ha enseñado, o cuando dos ideas nuevas caen en la misma misión.
- **Se quita o se funde** cuando repite la misma idea con otro disfraz y no añade decisión.
- **Nunca** se añade una misión que no nazca de una necesidad de alguien de la historia.
- **El último nivel de cada temporada** siempre es sin guion y encadena.
- Si cambia un número, se actualizan esta tabla, la ficha de la temporada y los contadores del código (ver [ARQUITECTURA.md](ARQUITECTURA.md)).

## Ideas en reserva

Vienen del plan original de 50 expedientes. El resto de aquel plan ya está cubierto por T3–T6 (inyección, cupones, precios, pasos saltados, carrera, enlaces de recuperación, rutas, subida de archivos, orígenes, peticiones forzadas, peticiones del servidor, mensajes sin firma, cadena del incidente e informe final). Estas cuatro no tienen sitio todavía. **No son misiones pendientes:** se usan solo si al construir o al probar con jugadores falta un peldaño, y siguiendo las reglas de arriba.

| Idea | El problema de alguien | Dónde encajaría |
|---|---|---|
| **La respuesta que delata si una cuenta existe** | Vera ve que «recuperar contraseña» contesta distinto si el correo está dado de alta. Arreglo: la misma respuesta siempre | Antes de T6-07: explica de dónde saca nombres de cuenta quien prueba contraseñas despacio |
| **Descargar o interpretar** | El mismo archivo inofensivo se abre como página o se descarga según cómo lo entregue el servidor | Detrás de T3-16, si los jugadores no entienden por qué importa «entregarlo siempre como imagen» |
| **La exportación que se publicó sin querer** | Un listado de muestra acabó en la carpeta pública al preparar una campaña. Nadie lo atacó: se quedó ahí | Curiosidad o nivel corto de T4, Acto III («Lo que se guarda mal») |
| **Una dirección con dos lecturas** | Dos direcciones que parecen iguales llevan a sitios distintos | Repaso de T4-04, atacando su lista de destinos permitidos |
