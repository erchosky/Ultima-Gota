# Diseño de ejercicios

Cómo se piensa, se escribe y se comprueba un ejercicio de Última Gota. Si vas a crear o tocar un nivel, este es el documento que manda.

## El problema que resolvemos

Quien empieza en ciberseguridad con plataformas en inglés suele acabar copiando comandos de una guía: pasa el reto y no sabe qué ha hecho, por qué funcionaba ni cuándo volvería a usarlo. Última Gota existe para lo contrario.

**Un ejercicio está bien hecho si, al terminarlo, el jugador puede contestar tres preguntas:**

1. **¿Qué he hecho?** Con sus palabras, sin jerga.
2. **¿Por qué funcionaba?** Qué había por dentro para que pasara.
3. **¿Dónde volvería a mirarlo?** En otra web, en su casa, en su trabajo.

## Qué tomamos de cada inspiración

| De dónde | Qué nos llevamos | Qué no |
|---|---|---|
| **OWASP Juice Shop** | Una tienda creíble con fallos reales; hallazgos ocultos que premian curiosear | Un tablero de retos sin historia; nombres de técnicas como enunciado |
| **Wargames (OverTheWire Bandit)** | Niveles cortos, una idea nueva cada vez, una clave que abre el siguiente | Dejar al jugador solo ante una terminal sin contexto |
| **TryHackMe** | Progresión guiada para principiantes; explicar antes de pedir | Preguntas de rellenar que se contestan copiando del texto |
| **Hack The Box** | El final sin guion, donde hay que encadenar lo aprendido | Empezar ahí; la dificultad por falta de información |

Lo propio: **cada reto le pasa a alguien**, todo está en español y casi nada es un ataque.

### Qué conservamos del plan original de 50 expedientes

Antes de las temporadas hubo un plan de 50 expedientes seguidos sobre la web de la tienda. Se abandonó porque era una sola herramienta durante 50 casos y pedía redactar evidencias. Estas ideas suyas siguen vigentes y están repartidas por este documento:

| Idea | Dónde vive ahora |
|---|---|
| **Predecir antes de probar:** decir qué se espera que pase, sin que haga falta acertar | Hecho en T1 (primer paso de cada expediente). En T4, solo como frase de invitación en las salas guiadas. Propuesta para T4–T6: ver «El bucle de cuatro tiempos» |
| **La pareja de pruebas:** un arreglo se comprueba con un uso legítimo que debe funcionar y un abuso que debe fallar | T1-15, los arreglos de T3 y T4 y la doble comprobación de T6 |
| **Decir qué no basta:** cada misión nombra el atajo que no cuenta como resuelto | Campo «Cómo se comprueba» de la ficha y lista de comprobación |
| **Lo que se consigue se usa:** una misión deja un dato, una cuenta o un papel que otra necesita | Lista de comprobación, apartado «Historia» |
| **Las tres capas de verdad:** lo probado ahora, lo que dice un registro antiguo y lo que es hipótesis | [HISTORIA.md](HISTORIA.md) |

Las ideas de misión de aquel plan que no tienen sitio todavía están en «Ideas en reserva» de [TEMPORADAS.md](TEMPORADAS.md).

## Los estilos de misión

Cada misión tiene un estilo. Sirve para variar el ritmo y para saber de qué inspiración se está tirando. En las tablas de progresión de cada temporada, cada misión lleva el suyo.

| Estilo | De dónde viene | Cómo es | Cuándo se usa |
|---|---|---|---|
| **Sala guiada** | TryHackMe | Concepto nuevo, explicado con una comparación, con un ejemplo o pasos. El jugador lo hace por primera vez acompañado | La primera vez que aparece una idea o una herramienta |
| **Nivel de wargame** | OverTheWire (Bandit) | Corto. Un encargo, una o dos órdenes, una clave al final. Poca explicación: se aprende haciéndolo | Para practicar una idea ya presentada, sobre todo en la terminal |
| **Hallazgo de tienda** | OWASP Juice Shop | Una aplicación que parece de verdad tiene un fallo. Se descubre usándola y fijándose | Fallos de aplicaciones web: en la tienda (T1) y en el portal (T3, T4) |
| **Máquina sin guion** | Hack The Box | Nadie dice los pasos. Hay que reconocer, entrar y llegar al final encadenando lo aprendido | El último nivel de cada temporada, y los exámenes de T5 |
| **Repaso** | Propio | Aplicar una idea conocida con un dato o un control nuevo. Atacar un arreglo | Para cerrar un acto y comprobar que se ha entendido |
| **Investigación** | Propio | Reunir registros, ordenarlos y unir solo lo que tiene prueba | El Día 0 (T5) y el cierre (T6) |
| **Guardia** | Propio | Leer lo que pasa, decidir si importa, actuar y medir el efecto sobre la tienda | Equipo azul (T6) |
| **Decisión** | Propio | No hay técnica: hay que elegir bien qué hacer y qué no | Momentos de criterio, como saber parar (T5-11) |

**Las curiosidades** son el otro préstamo de Juice Shop: hallazgos ocultos que ningún encargo pide y que premian a quien mira donde nadie le ha mandado.

**Regla de ritmo.** No más de tres misiones seguidas del mismo estilo. Después de una sala guiada, un nivel de wargame para practicar. Después de varios niveles, un hallazgo o un repaso.

**Lo que tienen todos en común, y que ninguna de las inspiraciones tiene:** lo pide una persona con nombre, por un motivo de su día, y termina con lo que esa persona dice o hace.

## Qué significa «resolver» una misión

El jugador siempre tiene que saber **qué se le pide**. Cada misión lo dice tres veces, de menos a más concreto:

1. **El encargo** (`brief`): alguien cuenta su problema con sus palabras. «Me ha llegado un pedido de menos cinco cajas.»
2. **La misión en una frase** (`mission`): qué tiene que conseguir. «Consigue añadir a la cesta una cantidad que el desplegable no ofrece.»
3. **La señal de que lo ha logrado:** algo que aparece en pantalla al conseguirlo. Una clave, un código de incidencia, una luz que cambia.

Si el jugador no sabría decir en una frase qué está intentando, la misión está mal escrita, por buena que sea la técnica.

**Lo que resuelve nunca es «la técnica»**, es el problema de una persona. No «haz una inyección SQL»: «averigua si desde el buscador se pueden leer los apuntes de Mara». La técnica es el medio, y su nombre aparece al final, cuando ya la ha usado.

## La ficha de una misión

Antes de escribir una misión nueva, rellena esto. Es el mismo esquema de las fichas de [`docs/temporadas/`](temporadas/).

| Campo | Pregunta que contesta |
|---|---|
| **Lo pide** | ¿Quién, y por qué le importa a esa persona? |
| **Qué pasa** | ¿Qué ha ocurrido hoy en la tienda? En dos frases, sin jerga |
| **Qué tiene que resolver** | ¿Qué debe conseguir el jugador? Un verbo y un resultado comprobable |
| **Idea nueva** | ¿Cuál es la única cosa nueva? Con su comparación de la vida diaria |
| **Cómo se resuelve** | El camino, paso a paso. Si no puedes escribirlo, la misión no está diseñada |
| **Cambia en cada partida** | ¿Qué dato varía para que no valga la solución de otro? |
| **Cómo se comprueba** | ¿Qué observa el sistema para darla por hecha? Nunca un texto libre. Y **qué no basta**: el atajo que el verificador tiene que rechazar («ver el botón desactivado sin probar la ruta») |
| **El arreglo** | ¿Cómo se corrige y qué uso legítimo tiene que seguir funcionando? |
| **Cómo acaba** | ¿Qué dice alguien? ¿Qué cambia en la tienda? ¿Qué pregunta queda? |

**Prueba rápida de calidad.** Tapa el campo «idea nueva» y lee solo «qué pasa» y «cómo acaba». Si sigue siendo una pequeña historia que se entiende, la misión es orgánica. Si sin la técnica no queda nada, es un reto con disfraz.

## El bucle de cuatro tiempos

Todo ejercicio sigue este orden.

1. **Una necesidad cotidiana.** Alguien de la tienda necesita algo concreto. Nunca «encuentra la bandera».
2. **Mirar primero lo normal.** Antes de romper nada, el jugador ve cómo funciona cuando funciona: una búsqueda corriente, el inventario previsto, el escaneo por defecto.
3. **Un experimento propio.** Hace algo y observa el efecto. Los datos son los de su partida, así que tiene que leer lo que le sale a él.
4. **Llevárselo fuera.** Al cerrar, compara lo que ha visto con dónde pasa eso mismo en la vida real, y ve la lectura de quien ataca y de quien defiende.

**Predecir antes de probar.** Entre el segundo tiempo y el tercero cabe una pregunta: «¿qué crees que va a pasar?». Quien se ha mojado antes de mirar se fija más en el resultado y recuerda mejor la sorpresa. T1 lo hace (**hecho**): cada expediente empieza con una predicción que no hace falta acertar. T2 y T3 no la tienen. T4 tiene, en las salas guiadas (01, 02, 06, 09 y 13), solo una frase que invita a pensarlo antes, sin opciones que elegir (**hecho**). **Propuesta** para T4–T6: una predicción de elegir entre dos o tres opciones en las salas guiadas, que nunca bloquea, no puntúa y no se pide en los niveles de wargame, donde rompería el ritmo.

## Una sola novedad por ejercicio

Un nivel introduce **una** idea. Lo demás debe ser conocido. Para cada habilidad, la exigencia sube en cuatro pasos:

1. **Primera vez:** se explica la necesidad, el concepto y dónde tocar. Puede haber un ejemplo completo.
2. **Práctica cercana:** se recuerda la herramienta y el jugador elige el dato.
3. **Otro contexto:** un problema distinto que pide la misma idea.
4. **Integración:** se combina con otras sin decir el orden.

La dificultad crece porque hay más cosas que relacionar, **no** porque se esconda información o se use vocabulario sin explicar.

## Subir de nivel sin dejar a nadie atrás

La escalera completa, con ejemplos de cada temporada, está en [TEMPORADAS.md](TEMPORADAS.md). Las reglas:

- **Cada temporada empieza un escalón por debajo de donde acabó la anterior**, porque trae una herramienta nueva.
- **Dentro de un acto, la primera misión es la más guiada.**
- **Nunca dos ideas nuevas en la misma misión.** Si hacen falta dos, son dos misiones.
- **Lo difícil se anuncia.** T3-4 dice al jugador «este nivel pide paciencia». Avisar no es regalar.
- **El final de cada temporada es sin guion**, y solo usa cosas ya practicadas.
- **Quien se atasca tiene salida siempre:** cuatro ayudas, y la última dice qué mirar.

## Las piezas de un nivel

Formato de las Temporadas 2 y 3 (`content/es/season-N/act-M.json`). Las temporadas nuevas deben seguirlo.

| Campo | Qué es | Cómo escribirlo |
|---|---|---|
| `title` | Título | Una imagen, no una técnica: «La comilla de Tere», no «Inyección SQL» |
| `sender` | Quién lo pide | Un personaje con motivo para pedirlo |
| `brief` | El encargo | En primera persona, con su voz. Cuenta qué pasa, por qué importa y qué hay que traer. Entre 4 y 8 frases |
| `mission` | La misión en una frase | Verbos de acción. Sin revelar el cómo |
| `concept` | La idea nueva | `title`, `text` (2–4 frases sin jerga) y `analogy` (una comparación cotidiana) |
| `anatomy` | Esquema opcional | Parte una línea o una dirección en trozos con su significado |
| `tools` | Qué puede necesitar | Nombre de la herramienta y para qué sirve. No la solución |
| `steps` | Pasos guiados | Solo en los primeros niveles de una herramienta nueva |
| `hints` | Ayudas | Cuatro voces (ver abajo) |
| `debrief` | Qué ha pasado | Lo que se ha demostrado, y sus límites |
| `everyday` | Dónde pasa fuera | Ejemplos de la vida del jugador |
| `red` / `blue` | Las dos lecturas | Cómo lo usa quien ataca y cómo se defiende |
| `closing` | Reacción | Réplicas de los personajes. Deja el gancho del siguiente |
| `fix` | El arreglo (T3) | Pregunta con tres opciones, una correcta; cada una explica por qué |

Cada acto termina con `actEnding`: una escena corta, lo aprendido y la pregunta siguiente.

## Las cuatro voces de ayuda

Las ayudas se piden, no penalizan y van de menos a más.

| Voz | Quién | Qué aporta |
|---|---|---|
| 1 | Quien vivió el problema | Un recuerdo de lo que pasó. Sin tecnicismos |
| 2 | Nico (u otro responsable) | Cómo se montó y por qué quedó así. Enseña la **causa** |
| 3 | La libreta de Lara | La misma señal en otro oficio. Enseña **cuándo aplicarlo fuera** |
| 4 | Lara | Qué mirar antes del siguiente paso |

- La cuarta voz **describe qué hacer con palabras**; no entrega la orden lista para pegar. Como los datos cambian por partida, tampoco podría.
- Cuando la técnica es **nueva de verdad**, sí puede enseñarse un ejemplo completo: el esquema del concepto (`anatomy`) parte la solución en piezas y explica cada una. Prohibir todo ejemplo deja tirado al principiante.
- Después de un ejemplo explicado, el nivel siguiente pide **reconocer el mismo patrón en otro sitio** sin el ejemplo delante.
- Ningún personaje da una pista sobre algo que no puede saber.

## Contra el copia y pega

Por orden de eficacia:

1. **Que haya una decisión.** El jugador elige entre varias opciones parecidas: qué proceso es el atascado, qué carpeta deja entrar, qué cuenta le interesa. Con `' OR 1=1` se entra como Tere; para entrar como Mara hay que entender la consulta.
2. **Mirar lo normal antes.** Si ha visto la búsqueda corriente, entiende qué cambia la suya.
3. **Datos distintos por partida.** Direcciones, puertos, nombres de archivos y tablas, contraseñas. La solución de otra persona no sirve.
4. **Señuelos.** Donde hay que comparar, las opciones equivocadas llevan códigos que no valen.
5. **Atacar el arreglo.** Hay niveles cuyo trabajo es comprobar que un parche aguanta y que el uso normal sigue funcionando.
6. **El final sin guion.** Cada temporada cierra con un nivel que encadena lo aprendido sin decir los pasos.

Cambiar nombres y claves evita que se comparta una respuesta, **pero no garantiza comprensión por sí solo**. Lo que la garantiza es que haya que decidir.

## Cómo se completa un ejercicio

**Por acciones y efectos que el sistema puede comprobar. Nunca por redactar.**

- En T1, el verificador comprueba peticiones reales, sesiones y estado guardado, y repite la prueba en un navegador limpio.
- En T2 se contrastan datos con fuentes consultadas o se reconocen accesos; solo dos niveles conservan clave de wargame. En T3 el motor reconoce el resultado, aplica el parche y exige repetir abuso y uso normal.
- **El cuaderno de campo es opcional.** Se guarda si se escribe y nunca impide avanzar. No hay texto libre obligatorio, ni se evalúa por longitud o palabras clave.
- Usar el sistema con normalidad **nunca** debe enseñar la clave. Hay una prueba automática que lo vigila.

**Hecho:** el contraste de T2 y los parches operativos de T3 sustituyen la entrega general de claves. Sigue pendiente observar con principiantes si el contraste requiere interpretar las fuentes o se resuelve por ensayo sin comprensión.

## El arreglo y el equipo azul

Enseñar solo a romper deja la mitad sin aprender.

- Todo fallo tiene su arreglo explicado, y el arreglo **conserva el uso legítimo**: Tere tiene que seguir pudiendo buscar su zumo con apóstrofo.
- Las opciones incorrectas de `fix` son **parches que la gente pone de verdad** (borrar caracteres, esconder el error, desactivar el botón). Cada una dice por qué no basta.
- Hay que distinguir **contener, corregir la causa y recuperar**. Son tres trabajos.
- Un intento bloqueado y una acción conseguida necesitan pruebas distintas.

## Honestidad técnica

El juego usa tres niveles de realismo. Hay que saber en cuál está cada cosa y no prometer más.

| Nivel | Qué es | Ejemplos |
|---|---|---|
| **Ejecución real local** | Ocurre de verdad dentro del laboratorio | Peticiones HTTP y sesiones de T1; consultas SQL de T3 contra SQLite |
| **Simulación causal** | Un modelo con reglas coherentes | Sistema de archivos, permisos, procesos, red, `nmap`, `ssh` de T2 |
| **Límite** | Lo que el modelo no reproduce | Un Linux completo; la entrega real de archivos al navegador en T3-16 |

Una simulación sirve si **respeta las relaciones que enseña**: lo que escucha en `127.0.0.1` no se alcanza desde fuera; el grupo de un archivo cuenta para los permisos; el escaneo por defecto no ve los puertos altos. Pintar una salida de texto no es simular.

Conceptos que hay que decir bien:

- Un error al escribir una comilla es un **indicio**, no una prueba de inyección.
- Contar intentos fallidos dice **dónde mirar**, no si es una avería o un ataque.
- Una cuenta identificada no es una persona identificada.
- Codificar no es cifrar.
- Una versión anunciada es una pista, no una vulnerabilidad confirmada.
- Que una revisión no encuentre nada en un rato no prueba que algo sea seguro.

## Seguridad y ética

- Todo es **local y ficticio**. Nada sale a Internet ni toca archivos del equipo.
- No se usan nombres de productos reales para fallos inventados ni se inventan identificadores de vulnerabilidades reales.
- Los personajes **piden permiso** antes de probar algo sobre una cuenta ajena, y el juego lo muestra.
- El texto recuerda que estas técnicas solo se usan en sistemas propios o con permiso de su dueño.
- Los datos personales del juego son inventados y se marcan como tales.

## Lista de comprobación antes de dar un nivel por terminado

**Historia**
- [ ] ¿Lo pide alguien con un motivo cotidiano?
- [ ] ¿Cada personaje habla de lo que sabe y con su voz?
- [ ] ¿Termina con una reacción humana y un gancho?
- [ ] ¿Respeta el canon y las tres capas de verdad?
- [ ] ¿Usa algo conseguido en una misión anterior, o deja algo (un dato, una cuenta, un papel) que usará otra?

**Aprendizaje**
- [ ] ¿Hay una sola idea nueva?
- [ ] ¿El jugador ve primero el comportamiento normal?
- [ ] ¿Tiene que tomar una decisión, no solo repetir?
- [ ] ¿La comparación cotidiana aclara de verdad?
- [ ] ¿`everyday`, `red` y `blue` dicen algo que sirva fuera del juego?
- [ ] ¿Las ayudas van de menos a más y la última no regala una orden para pegar?

**Mecánica**
- [ ] ¿Se resuelve con lo que el propio nivel enseña?
- [ ] ¿Cambian los datos entre partidas?
- [ ] ¿El uso normal nunca enseña la clave?
- [ ] ¿Un barrido general (un `grep`, un «muéstramelo todo») no entrega la respuesta sin entender?
- [ ] ¿El arreglo conserva el uso legítimo?
- [ ] ¿Está escrito qué no basta, y hay una prueba que lo intenta y falla?

**Pruebas**
- [ ] ¿Hay una prueba que resuelve el nivel leyendo solo lo que ve un jugador, en varias partidas?
- [ ] ¿`npm run check:content` pasa?
- [ ] ¿No hay claves, direcciones concretas ni cargas completas escritas en el contenido?
