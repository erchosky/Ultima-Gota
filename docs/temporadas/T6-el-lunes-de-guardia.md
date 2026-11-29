# Temporada 6 · El lunes de guardia

> **HECHO. Temporada jugable de 22 niveles.** Esta ficha describe el motor y los encargos construidos. Contiene soluciones de autor: no se sirve desde el juego.

**22 niveles en cinco actos. Semanas 8 a 12 de la historia. Equipo azul.**

## De qué va

Durante cinco temporadas el aprendiz ha hecho una sola pregunta: *¿por dónde se puede entrar?* Esta temporada hace la otra: ***si alguien está entrando ahora mismo, ¿nos enteramos? ¿Y qué hacemos?***

El lunes la tienda abre después del fin de semana de revisión. Entran los pedidos atrasados, los de los bares, las reclamaciones. Y a media mañana **Tere llama enfadada**: su pantalla dice que el pedido de los jueves está «entregado», y en su bar no hay ninguna caja. Javi enseña su hoja de ruta: no ha pasado todavía por allí.

A la vez, el lector de códigos de Sam está escupiendo cuatrocientos errores por minuto, en el panel hay una docena de avisos de «intento bloqueado» y Vera tiene tres clientes preguntando por WhatsApp. **Nadie sabe cuáles de esas cosas son una avería, cuáles un despiste y cuáles alguien haciendo algo que no debe.**

Mara no cierra. Dice: «Esto no lo paro. Organizamos una guardia.»

**La regla de toda la temporada:** cada cosa que se haga para defender se comprueba **dos veces**: que lo malo queda bloqueado **y** que la tienda sigue vendiendo. Una defensa que impide trabajar es otra avería.

**No es un centro de operaciones.** Es una tienda de zumos con un portátil encima de una caja de naranjas y una libreta. La guardia son tres personas que se turnan.

## Por qué el giro tiene sentido

- **No se reabre ningún fallo ya arreglado.** Lo que se cerró en las Temporadas 3, 4 y 5 sigue cerrado. Por eso hay «intentos bloqueados»: las defensas funcionan, y ahora alguien tiene que leer lo que dicen.
- **El jugador reconoce los ataques porque los ha hecho.** Ve en un registro la comilla de Tere, el cupón repetido, el barrido de la red, la contraseña de fábrica. Esa es la recompensa de toda la saga: **sabe leerlo porque lo escribió él.**
- **La mayoría de las alarmas no son ataques.** Igual que en el resto de la historia.

## Qué sabe el jugador al entrar y al salir

- **Al entrar:** todo el lado ofensivo. Sabe cómo se hace cada cosa.
- **Al salir:** leer registros de varias fuentes y seguir una operación de punta a punta, normalizar horas, distinguir avería, error y actividad indebida, comprobar si un intento tuvo éxito o fue bloqueado, analizar un correo falso, verificar la autenticidad e integridad de un mensaje o un archivo, contener sin romper, revocar lo justo, restaurar una copia, escribir una regla de detección y saber qué se le escapa, y evaluar una petición de acceso por lo que permite y no por quién la hace.

## Cómo se juega

Tres herramientas nuevas dentro del juego. Se presentan una a una.

### 1. El visor de turno
Una lista de sucesos de toda la tienda: web, portal, almacén, reparto, red. Cada línea tiene **fuente, hora, cuenta, acción y resultado**. Se filtra, se ordena y se puede abrir el dato original.

Es un registro de verdad dentro del laboratorio: lo genera un **motor de tráfico determinista** que mezcla, de forma distinta en cada partida:
- **Actividad legítima:** Tere pidiendo, Bruno olvidando su contraseña, Mercurio confirmando entregas, doña Carmen subiendo facturas.
- **Ruido:** el lector de Sam, la impresora sin papel, la copia de las tres y diez.
- **Actividad indebida:** secuencias de ataque que el jugador conoce, a veces bloqueadas y a veces no.

### 2. La mesa de medidas
Donde se actúa: bloquear un origen, cerrar una sesión, cambiar un permiso, activar una regla, restaurar una copia. **Cada medida cambia de verdad el comportamiento del escenario** y se puede deshacer.

### 3. El estado de la tienda
Cuatro luces: **se puede pedir · se puede pagar · se prepara · se reparte**. Cada luz se calcula a partir de las medidas del escenario: bloqueo de clientes, aceptación de avisos, acceso a sesiones y restauración de datos. Son efectos del modelo local, no peticiones a los servicios reales de T1. Si una medida rompe algo, la luz cambia y dice qué ha dejado de funcionar.

**Cómo se comprueba.** Siempre por **doble comprobación**: se relanza el ataque (debe fallar) y se relanza el pedido de prueba (debe llegar). Para el jugador no es un mecanismo nuevo: es la hoja de comprobaciones que Nico pegó en la pared en T4-18, que ahora se ejecuta desde la mesa. No hay claves que pegar ni texto que redactar. Una respuesta «200 correcto» no basta: se comprueban permisos y resultados del modelo. En recuperación se muestran los precios y los pedidos conservados, con número, dueño, importe y estado.

**Sin cronómetro.** La historia tiene prisa; el jugador, no. Los sucesos esperan.

## Lo que contiene el motor

- **Motor de tráfico** determinista por partida: actores legítimos, ruido y secuencias de ataque en un modelo causal propio que representa las operaciones conocidas de las temporadas anteriores.
- **Registros por fuente**, con formatos y relojes distintos (unos en hora universal, otros en hora local).
- **Visor** con filtros y acceso al dato original.
- **Medidas con efecto:** reglas de cortafuegos entre máquinas y redes, bloqueo y revocación de sesiones, permisos, parches conmutables, restauración de copias.
- **Batería doble** desde la mesa: lo indebido y el trabajo legítimo. Cambiar o deshacer una medida invalida las dos comprobaciones anteriores.
- **Reglas de detección** sencillas (condición sobre campos + umbral) que se evalúan contra el tráfico y cuentan aciertos, falsas alarmas y casos que se escapan.
- **Bandeja de correo de práctica** con cabeceras legibles. Ningún adjunto se ejecuta.

## Curva de dificultad

El lado azul empieza **otra vez desde abajo**. Saber atacar no enseña a leer registros.

| Acto | Pregunta | Dificultad |
|---|---|---|
| I · Aprender a mirar el turno | ¿Qué está pasando? | Baja: una herramienta nueva, muy guiada. Ningún ataque |
| II · Separar el grano | ¿Esto es una avería, un despiste o alguien? | Media: comparar y decidir con pruebas |
| III · Lo que llega de fuera | ¿Este mensaje es de quien dice ser? | Media: conceptos nuevos, uno por nivel |
| IV · Tomar medidas | ¿Cómo lo paro sin romper nada? | Alta: cada decisión tiene un coste visible |
| V · La guardia | ¿Podemos con un día de verdad? | Muy alta: simulacro completo y cierre de la saga |

## Progresión misión a misión

Escalones y estilos explicados en [TEMPORADAS.md](../TEMPORADAS.md) y [DISENO-DE-EJERCICIOS.md](../DISENO-DE-EJERCICIOS.md).

| # | Misión | Escalón | Estilo | Lo que se aprende, con su nombre |
|---|---|---|---|---|
| 01 | El primer turno | 1 | Sala guiada | Leer un registro |
| 02 | Un pedido, cinco registros | 1 | Sala guiada | Seguir una operación por su identificador |
| 03 | La misma hora no siempre se escribe igual | 1 | Sala guiada | Normalizar horas |
| 04 | Lo que decía la pantalla de Tere | 2 | Guardia | Contrastar un registro con la realidad; no todo lo raro es un ataque |
| 05 | El ruido de siempre | 2 | Guardia | Apartar ruido conocido sin perder visibilidad |
| 06 | Bruno no se acuerda | 3 | Guardia | Falso positivo: un cliente que olvida la clave |
| 07 | Despacio y con buena letra | 3 | Guardia | Detectar un ataque lento a contraseñas |
| 08 | La comilla, vista desde dentro | 3 | Guardia | Reconocer una inyección en un registro; intento no es éxito |
| 09 | Un aviso de Dani | 3 | Guardia | Verificar una pista contra los datos |
| 10 | Lo que Dani exageró | 3 | Guardia | Distinguir bloqueado de conseguido |
| 11 | El correo de la gestoría | 3 | Sala guiada | Análisis de un correo de suplantación (phishing) |
| 12 | ¿Quién puede confirmar una entrega? | 4 | Sala guiada | Autenticidad de un mensaje: firma con clave compartida (HMAC) |
| 13 | El mismo mensaje, dos veces | 4 | Guardia | Ataques de repetición |
| 14 | La copia de anoche, ¿es la de anoche? | 4 | Sala guiada | Integridad con resúmenes (hash) y referencia fiable |
| 15 | Una medida acotada | 7 | Guardia | Contención: bloquear lo justo |
| 16 | Sesiones y permisos | 7 | Guardia | Revocar sesiones y credenciales |
| 17 | La puerta entre las dos calles | 7 | Guardia | Regla de cortafuegos entre redes |
| 18 | Recuperar sin perder el trabajo | 7 | Guardia | Restaurar parcialmente desde una copia |
| 19 | Una regla que sirva | 7 | Guardia | Regla de detección: falsas alarmas y casos que se escapan |
| 20 | La excepción de mantenimiento | 7 | Guardia | Evaluar una petición de acceso por su alcance |
| 21 | Guardia ensayada | 7 | Simulacro | Respuesta a un ataque simulado con la tienda abierta |
| 22 | El turno puede continuar | 7 | Investigación + guardia | Reconstruir hechos y decidir accesos |

## Los personajes en esta temporada

Es la temporada donde cada uno **recoge lo que ha aprendido**.

- **Mara** dirige. No toca un teclado, pero es quien decide qué se para y qué no, y por qué. Su pregunta de siempre, «¿con esto seguimos vendiendo?», se convierte en la regla de la temporada. Al final renegocia con Arturo, de pie y con papeles.
- **Lara** presenta a **Irene**, una antigua compañera que lleva años en defensa y que viene «un par de mañanas». Lara reconoce delante de todos que de esto sabe menos: «Yo sé cómo se entra. Irene sabe cómo se nota.» Es la primera vez que la mentora pide ayuda.
- **Irene** (nueva) es seca, ordenada y alérgica a las prisas. Su frase: «Primero mira. Luego mira otra vez. Luego tocas.» Enseña el visor y se va en cuanto el aprendiz se defiende solo. No sustituye a Lara: la completa.
- **Nico** ya no es el que deja cosas provisionales. Es quien escribe la primera regla de detección, y lo hace bien a la segunda.
- **Sam** resulta imprescindible: es el único que sabe qué ruido es «el de siempre». Sin él, medio registro parecería un ataque. Arregla por fin el cable del lector, en el penúltimo nivel, y media tienda nota el silencio.
- **Vera** es la primera línea: los clientes le cuentan lo que el registro no dice. Aprende a preguntar «¿a qué hora exacta?».
- **Javi** aporta lo que pasa en la calle, que es lo único que no está en ningún registro. Su hoja de ruta resuelve el primer misterio.
- **Tere** abre la temporada enfadada y con razón. La cierra brindando.
- **Doña Carmen** recibe un correo que imita a uno de sus clientes. **No pica.** Lo detecta porque la factura lleva un tipo de IVA que ese cliente no usa. Ella no sabe de cabeceras; sabe de facturas.
- **Alba y Bruno** aparecen en el tráfico legítimo. Bruno se equivoca tres veces de contraseña: es un falso positivo con nombre y apellidos.

### Arturo: la caída

La temporada en la que pierde. No con una detención: **deja de ser necesario**.

- Un aviso del visor apunta a un aparato suyo: la impresora de sustitución que prestó en la Temporada 2 sigue llamando a ServiBarrio cada noche. No roba nada: envía cuántas etiquetas se imprimen, para facturar. Pero nadie lo sabía.
- Pide que se retire esa alerta «porque es un falso positivo» y que se le mantenga un acceso de soporte «por contrato» (nivel 20). El jugador mira **qué permite ese acceso** y qué hace cada noche. No se decide por antipatía: se decide por lo que se ve.
- Cuando se le acaba el argumento, hace lo de siempre: **culpa a Dani** delante de todos. Esta vez hay un registro que dice quién configuró qué y cuándo.
- **Su mejor escena de cobarde:** durante el simulacro (nivel 21), sin saber que es un ensayo, llama a Mara para ofrecerle «una solución de emergencia» con cuota mensual, antes de que nadie le haya contado que pasa algo. Mara pone el altavoz.
- **Cierre.** Mara no rompe el contrato: lo cumple hasta el último día, con todo por escrito, los accesos justos y una fecha de fin. Arturo se va diciendo que «ya le llamarán». Javi: «Adiós, Arturito.» Es la única vez que se lo dicen a la cara.

### Dani: se resuelve

- **Primera escena de la temporada:** Lara le pregunta por los pagos. Dani contesta la verdad a medias: sí, Arturo le debe dinero y le va pagando; sí, a veces le cuenta «cómo van las cosas»; no, nunca nada importante. **Y es casi todo cierto.**
- **Nivel 9:** da un aviso bueno. Hay una cuenta de mantenimiento antigua, de cuando él instalaba, que sigue activa. Tiene razón, y el jugador lo comprueba.
- **Nivel 10:** exagera. Presenta una docena de intentos bloqueados como «una filtración en curso» y propone que le contraten una vigilancia semanal. El jugador ve en el registro que todos fueron rechazados. No miente del todo: hincha.
- **Nivel 20:** pide una excepción para su cuenta. Es razonable y es más de lo que necesita. Se mide.
- **Nivel 21, el simulacro:** el equipo ha decidido no contarle que es un ensayo. A media mañana, **Arturo llama a Mara ofreciendo ayuda**. Alguien se lo ha dicho.
- **Nivel 22, la elección:** el visor no miente: el aviso a Arturo salió del móvil de Dani, a los cuatro minutos de empezar. Pero el mismo registro enseña otra cosa: **a los seis minutos, Dani estaba cerrando por su cuenta la cuenta antigua que él mismo había señalado**, la única vía real que el simulacro iba a usar. Hizo las dos cosas.
  
  Dani, delante de todos: «Le avisé porque me debe tres meses y me paga cuando le sirvo de algo. Y cerré la cuenta porque era lo que había que hacer. Las dos cosas son verdad.»
  
  **El jugador no elige si Dani es bueno o malo.** Elige, en la mesa de medidas, **qué accesos tiene Dani a partir de mañana**, viendo qué permite cada uno. Y Mara decide lo suyo: le paga ella los tres meses que le debe Arturo, como adelanto de trabajo, **para que no le deba nada a nadie**. Con contrato. Con accesos justos.
  
  Sam: «Sabía que era de los nuestros.» Nico: «No lo sabías.» Lara: «No lo sabía nadie. Por eso lo hemos mirado.»

**La lección que cierra la saga:** a la gente no se la juzga por de qué lado dice estar, sino por lo que hace y por lo que se puede comprobar. Y a veces la respuesta es «las dos cosas».

## Ejercicios

### Acto I · Aprender a mirar el turno

#### 01 · El primer turno
- **Lo pide:** Irene
- **Qué pasa:** Lunes, 08:30. La tienda abre. Irene pone un portátil encima de una caja de naranjas: «Antes de buscar nada raro, tienes que saber qué cara tiene un día normal.»
- **Qué tiene que resolver:** Encontrar en el visor el pedido que Tere acaba de hacer y leer sus cinco campos.
- **Idea nueva:** Un registro. Cada cosa que pasa deja una línea: quién, cuándo, qué y con qué resultado. Es el libro de caja de un bar: cada cobro, una línea.
- **Cómo se resuelve:** El visor recoge el pedido de Tere para el jueves; se empieza por esa operación normal. Filtrar el visor por la cuenta `tere`. Abrir la línea y leerla.
- **Cómo se comprueba:** El jugador señala la línea correcta y relaciona cada campo con lo que significa.
- **Cómo acaba:** Irene: «Bien. Eso es normal. Ahora ya sabes qué es normal. Lo demás es comparar.»

#### 02 · Un pedido, cinco registros
- **Lo pide:** Vera
- **Qué pasa:** Una clienta pregunta dónde está su pedido. Vera quiere poder contestar eso sin llamar a tres personas.
- **Qué tiene que resolver:** Seguir un pedido desde que se hace en la web hasta que Javi lo entrega, a través de las fuentes que lo tocan.
- **Idea nueva:** Un identificador que se repite. Una operación pasa por varios sistemas y en todos lleva el mismo número: con él se cose la historia. Es el número de seguimiento de un paquete.
- **Cómo se resuelve:** Tomar el número del pedido y buscarlo en cada fuente: portal (creado, pagado), almacén (etiqueta impresa), reparto (recogido, entregado).
- **Cómo se comprueba:** Los cinco sucesos, en orden, cada uno de su fuente.
- **Cómo acaba:** Vera se apunta el truco en un pósit y lo pega en la pantalla.

#### 03 · La misma hora no siempre se escribe igual
- **Lo pide:** Irene
- **Qué pasa:** En el pedido anterior, los relojes sin normalizar ponen el cambio de estado del portal antes de la recogida y la entrega que lo explican.
- **Qué tiene que resolver:** Darse cuenta de que el almacén apunta la hora local y el portal la universal, y ponerlas en la misma.
- **Idea nueva:** Normalizar horas. Ya se vio en la Temporada 5 con doña Carmen; aquí se convierte en costumbre: **lo primero, todos los relojes iguales.**
- **Cómo se resuelve:** Activar en el visor «mostrar todo en la misma hora». El orden imposible desaparece.
- **Cómo se comprueba:** La secuencia queda en orden.
- **Cómo acaba:** Irene: «La mitad de los "ataques" que he visto en mi vida eran dos relojes distintos.»

#### 04 · Lo que decía la pantalla de Tere
- **Lo pide:** Tere
- **Qué pasa:** El misterio del lunes. La pantalla de Tere dice «entregado» y no hay cajas. Vera teme que alguien haya cambiado el estado. Arturo, que pasaba por allí: «Os han entrado. Lo sabía.»
- **Qué tiene que resolver:** Averiguar qué marcó ese pedido como entregado, y cuándo.
- **Idea nueva:** Contrastar el registro con la calle. Lo que dice una pantalla es lo que alguien o algo apuntó. Hay que ver quién.
- **Cómo se resuelve:** Seguir el pedido (nivel 2). El «entregado» lo puso la PDA de Javi a las 09:02. Javi mira su PDA: marcó la entrega del bar de la plaza y, con la pantalla mojada, se le fue el dedo a la línea de arriba. Su hoja de ruta de papel lo confirma.
- **Cómo se comprueba:** El jugador identifica la fuente del cambio (la PDA, con la cuenta de Javi) y descarta que haya otra sesión implicada.
- **Cómo acaba:** Javi: «Lo arreglo ahora mismo y le llevo las cajas la primera.» Tere, por teléfono: «Y un zumo de regalo.» Lara, a Arturo: «No ha entrado nadie. Se le fue el dedo.» **Primera lección del lado azul: no todo lo raro es un ataque.**

#### 05 · El ruido de siempre
- **Lo pide:** Sam
- **Qué pasa:** El visor está lleno de errores del lector de códigos: cuatrocientos por minuto. Irene, que es nueva, cree que es grave. Sam se ríe: «Eso lleva así desde verano. Es el cable.»
- **Qué tiene que resolver:** Comprobar que ese ruido es el del lector que ya se vio en la Temporada 2, y apartarlo del visor **sin dejar de ver** lo que venga de ese mismo aparato y no sea el error de siempre.
- **Idea nueva:** Ruido conocido. Para ver lo raro hay que apartar lo de siempre, pero con cuidado: apartar un error no es apartar una máquina.
- **Cómo se resuelve:** Filtrar por ese mensaje concreto de error, no por la dirección del lector. Queda visible un único suceso distinto del mismo aparato: un inicio de sesión en su acceso de mantenimiento.
- **Cómo se comprueba:** El filtro esconde el error repetido y deja pasar el otro suceso.
- **Cómo acaba:** Irene: «Si hubieras escondido la máquina entera, no habrías visto eso.» Sam: «¿Ves? El cable sirve para algo.»

**Cierre del acto.** Mediodía. Tere tiene sus cajas. Mara: «O sea, que de todo lo de esta mañana, ¿cuánto era alguien haciendo algo malo?» Irene: «De momento, nada. Queda una cosa por mirar.»

### Acto II · Separar el grano

#### 06 · Bruno no se acuerda
- **Lo pide:** Vera
- **Qué pasa:** Una alerta: «cinco intentos fallidos en la cuenta de Bruno». Arturo ya ha dicho en el mostrador que «os están atacando las cuentas».
- **Qué tiene que resolver:** Decidir si es un ataque o un cliente que no se acuerda.
- **Idea nueva:** Contexto. El mismo número de fallos significa cosas distintas según de dónde vienen, a qué ritmo y cómo acaban.
- **Cómo se resuelve:** Mirar los cinco intentos: mismo origen de siempre (su casa), separados por medio minuto, y el sexto es un «he olvidado mi contraseña» seguido de un inicio correcto. Vera confirma: Bruno le ha escrito.
- **Cómo se comprueba:** El jugador lo clasifica como error de usuario y señala los tres datos que lo sostienen.
- **Cómo acaba:** Vera: «Le digo a Bruno que se lo apunte.» Lara: «Dile que use un gestor. Sam le enseña.»

#### 07 · Despacio y con buena letra
- **Lo pide:** Irene
- **Qué pasa:** Lo contrario. No hay ninguna alerta, porque nadie ha superado cinco fallos seguidos. Pero Irene ha visto algo.
- **Qué tiene que resolver:** Encontrar un origen que prueba una contraseña distinta en una cuenta distinta cada diez minutos, desde hace dos días.
- **Idea nueva:** Lo lento no hace ruido. El jugador lo aprendió desde el otro lado en la Temporada 2: quien ataca con cuidado va despacio y reparte los intentos.
- **Cómo se resuelve:** Agrupar los fallos por origen en lugar de por cuenta, y ampliar el periodo a tres días. Un origen destaca: pocos fallos por cuenta, muchas cuentas.
- **Cambia en cada partida:** El origen y el ritmo.
- **Cómo se comprueba:** El jugador señala el origen y los dos datos que lo distinguen de Bruno: muchas cuentas, ritmo de reloj.
- **Cómo acaba:** Irene: «A Bruno lo viste porque gritaba. A este, porque has cambiado la pregunta.»

#### 08 · La comilla, vista desde dentro
- **Lo pide:** Nico
- **Qué pasa:** El portal ha registrado búsquedas extrañas. Nico las enseña con cierto orgullo: todas devolvieron cero resultados.
- **Qué tiene que resolver:** Reconocer en el registro un intento de inyección, comprobar si alguno funcionó y saber qué buscaba.
- **Idea nueva:** Intento no es éxito. Ver un ataque en un registro no significa que haya funcionado. Hay que mirar **la respuesta**, no la petición.
- **Cómo se resuelve:** Filtrar las búsquedas con comilla. Son las mismas cargas que el jugador escribió en la Temporada 3. Mirar el resultado de cada una: cero filas, sin error. Y hay una búsqueda legítima entre ellas: Tere, buscando su «d'estiu».
- **Cómo se comprueba:** El jugador marca los intentos, marca que ninguno tuvo éxito y **no** marca la búsqueda de Tere.
- **Cómo acaba:** Nico: «Aguantó.» Lara: «Aguantó porque lo atacamos antes nosotros.» Es el momento en que el jugador entiende para qué servía todo lo anterior.

#### 09 · Un aviso de Dani
- **Lo pide:** Dani
- **Qué pasa:** Dani pide hablar. Dice que, cuando instalaba para Arturo, dejaba siempre una cuenta de mantenimiento con la misma contraseña en todos los aparatos. Que aquí la cambiaron en la impresora y en el lector, pero que **hay un tercer sitio**.
- **Qué tiene que resolver:** Comprobar si lo que dice Dani es verdad.
- **Idea nueva:** Una pista se verifica contra los datos, venga de quien venga. Si es cierta, se agradece. Si no, se apunta.
- **Cómo se resuelve:** Buscar en el visor inicios de sesión de esa cuenta. Aparece en el disco de copias del despacho de doña Carmen, activa, usada por última vez hace dos años. Dani tenía razón.
- **Cómo se comprueba:** El jugador encuentra la cuenta, dónde está y cuándo se usó por última vez.
- **Cómo acaba:** Nico, a regañadientes: «Vale. Gracias.» Dani: «Me lo debía.» Lara lo apunta en la columna de la izquierda.

#### 10 · Lo que Dani exageró
- **Lo pide:** Mara
- **Qué pasa:** Al día siguiente, Dani vuelve con cara seria: dice que ha estado mirando y que «os están sacando datos ahora mismo», que hay una docena de accesos a la carpeta de facturas. Propone encargarse él de la vigilancia, por una cuota.
- **Qué tiene que resolver:** Comprobar cuántos de esos accesos consiguieron algo.
- **Idea nueva:** Bloqueado frente a conseguido. Un intento rechazado y una lectura lograda dejan rastros distintos, y confundirlos, por error o por interés, cambia toda la decisión.
- **Cómo se resuelve:** Abrir los sucesos de ese origen. Todos tienen resultado «denegado»; ninguno transfirió datos. Son el origen lento del nivel 7 probando la carpeta. Hay un intento real, y está parado.
- **Cómo se comprueba:** El jugador cuenta los intentos del origen investigado, abre sus originales y contrasta resultado y bytes. El total varía entre once y trece; las lecturas legítimas de Carmen no forman parte de esa serie.
- **Cómo acaba:** Mara: «Dani, eso no es lo que me has dicho.» Dani: «Bueno… podían haber entrado.» Lara lo apunta en la columna de la derecha. Sam: «Se ha pasado, pero ayer acertó.» Las dos columnas tienen ya una línea cada una.

**Cierre del acto.** Irene: «Tres cosas en dos días. Un cliente despistado, uno que va despacio y un amigo que hincha. Solo una es un problema.» Mara: «¿Y el que va despacio?» Irene: «Ese sigue ahí. Pero antes hay que mirar el correo de Carmen.»

### Acto III · Lo que llega de fuera

#### 11 · El correo de la gestoría
- **Lo pide:** Doña Carmen
- **Qué pasa:** Doña Carmen ha recibido un correo de «la mercería», uno de sus cuarenta clientes, con una factura adjunta y prisa por pagarla. No lo ha abierto. «El IVA está mal. La mercería va en recargo de equivalencia. Esto no lo ha hecho Pili.»
- **Qué tiene que resolver:** Encontrar, en el correo, las señales de que no viene de quien dice.
- **Idea nueva:** Suplantación por correo. El nombre que se ve lo escribe quien envía. Lo que no puede falsear tan fácil está en las cabeceras. Es una carta con el remite de tu banco y matasellos de otra ciudad.
- **Cómo se resuelve:** En la bandeja de práctica, abrir las cabeceras: el nombre dice «Mercería Pili» y la dirección real es de otro dominio; la respuesta va a un tercero; el enlace del texto no lleva adonde dice. Y la pista de doña Carmen: el IVA.
- **Cómo se comprueba:** El jugador marca al menos tres señales. **El adjunto no se abre ni se ejecuta en ningún momento.**
- **El arreglo:** No es técnico: confirmar por otro canal. Doña Carmen llama a Pili por teléfono. Pili no ha enviado nada.
- **Cómo acaba:** Doña Carmen: «Yo de cabeceras no sé. Pero de facturas, un rato.» Irene: «Eso es exactamente lo que hay que saber.»

#### 12 · ¿Quién puede confirmar una entrega?
- **Lo pide:** Javi
- **Qué pasa:** Después de lo del lunes, Javi pregunta algo que nadie se había preguntado: si su PDA puede marcar un pedido como entregado, ¿qué impide que lo haga otro aparato que diga ser su PDA? Es exactamente lo que pasó el Día 0 con el mensaje de las 09:10.
- **Qué tiene que resolver:** Comprobar que el portal acepta avisos de entrega sin verificar quién los manda, y distinguir uno auténtico de uno falso cuando van firmados.
- **Idea nueva:** Autenticidad de un mensaje. Una firma con una clave compartida demuestra que el mensaje viene de quien tiene la clave y que no se ha cambiado por el camino. Es el sello de lacre: no dice qué pone la carta, dice que no la han abierto.
- **Cómo se resuelve:** Comparar en el visor dos avisos de entrega: uno con firma válida y otro sin firma, y ver que el portal aceptó los dos. Activar en la mesa de medidas «exigir firma».
- **La doble comprobación:** el aviso sin firma se rechaza; el de la PDA de Javi sigue entrando.
- **Cómo acaba:** Javi: «O sea, que lo de aquel día pudo ser cualquiera que supiera cómo escribir el aviso.» Lara: «Cualquiera. Por eso no pusimos un nombre.»

#### 13 · El mismo mensaje, dos veces
- **Lo pide:** Nico
- **Qué pasa:** Con la firma puesta, Nico está tranquilo. Irene le hace una pregunta: «¿Y si alguien copia un aviso bueno, con su firma buena, y te lo manda otra vez mañana?»
- **Qué tiene que resolver:** Demostrar que un aviso auténtico, repetido, se acepta de nuevo; y cerrarlo.
- **Idea nueva:** Repetición. Una firma válida no caduca sola. Hace falta algo que haga único cada mensaje: un número de un solo uso o una hora. Es el tique del aparcamiento: es auténtico, pero no vale dos veces.
- **Cómo se resuelve:** Reenviar desde la mesa un aviso firmado de ayer: entra. Es la misma idea que el reintento de Mercurio del Día 0 y que el cupón de la Temporada 3. Activar «rechazar avisos repetidos o antiguos».
- **La doble comprobación:** el aviso repetido se rechaza; uno nuevo entra.
- **Cómo acaba:** Nico: «Lo arreglé a la primera y estaba a medias.» Irene: «A la segunda está bien. Casi nadie llega a la segunda.»

#### 14 · La copia de anoche, ¿es la de anoche?
- **Lo pide:** Mara
- **Qué pasa:** Antes de tocar nada más, Mara quiere estar segura de una cosa: si mañana hay que recuperar la tienda desde una copia, ¿esa copia es buena?
- **Qué tiene que resolver:** Comprobar que la copia de anoche no ha cambiado desde que se hizo.
- **Idea nueva:** Integridad. Un resumen (hash) es una huella del archivo: si cambia una letra, cambia la huella. Sirve **solo** si la huella de referencia está guardada en un sitio de fiar. Una huella guardada al lado del archivo la cambia el mismo que cambie el archivo.
- **Cómo se resuelve:** Calcular el resumen de la copia y compararlo con el apuntado. Hay dos referencias: una en la misma carpeta y otra en el parte impreso que Sam cuelga cada mañana. Una de las tres copias anteriores, variable por partida, no coincide con el parte de papel y sí con el archivo de al lado.
- **Cómo se comprueba:** El jugador identifica qué copia es fiable y cuál de las dos referencias sirve.
- **Cómo acaba:** Sam: «¿Mi parte de papel sirve para algo?» Irene: «Tu parte de papel es lo único que no se puede cambiar desde un ordenador.» Sam lo plastifica.

**Cierre del acto.** Mara tiene una lista en la servilleta: el que va despacio, la cuenta antigua de Dani, la impresora que llama por las noches. «Vale. Ya sabemos mirar. Ahora, ¿qué hacemos?»

### Acto IV · Tomar medidas

#### 15 · Una medida acotada
- **Lo pide:** Mara
- **Qué pasa:** Hay que parar al origen lento del nivel 7. Nico propone lo rápido: bloquear todo el rango del que viene.
- **Qué tiene que resolver:** Bloquear ese origen sin dejar fuera a nadie más.
- **Idea nueva:** Contener con precisión. Una medida demasiado ancha es una avería que has provocado tú.
- **Cómo se resuelve:** Se puede probar primero el bloqueo ancho: la luz de «se puede pedir» se pone roja. En ese rango está la conexión del bar de Tere. Deshacer. Bloquear solo la dirección concreta.
- **La doble comprobación:** el origen lento queda fuera; Tere hace su pedido.
- **Cómo acaba:** Nico: «Iba a dejar a Tere sin zumo.» Mara: «Ibas a dejarme a mí sin Tere.»

#### 16 · Sesiones y permisos
- **Lo pide:** Vera
- **Qué pasa:** Entre los intentos lentos, uno acertó: la cuenta de un bar pequeño, con una contraseña floja. No ha hecho nada todavía, pero la sesión está abierta.
- **Qué tiene que resolver:** Cortar ese acceso con lo justo.
- **Idea nueva:** Revocar. Cambiar una contraseña no cierra las sesiones que ya están abiertas (la Temporada 3 lo enseñó desde el otro lado). Hay que cerrar la sesión, cambiar la clave y mirar qué hizo.
- **Cómo se resuelve:** Tres opciones en la mesa: borrar la cuenta, cerrar todas las sesiones de todo el mundo, o cerrar las sesiones de esa cuenta y forzar cambio de contraseña. Revisar en el visor qué hizo la sesión: solo miró el catálogo.
- **La doble comprobación:** la sesión intrusa deja de funcionar; el dueño del bar entra con su clave nueva y los demás clientes no se enteran.
- **Cómo acaba:** Vera llama al dueño. Es la conversación más difícil de la semana, y la hace bien: qué pasó, qué no pasó y qué tiene que hacer él.

#### 17 · La puerta entre las dos calles
- **Lo pide:** Doña Carmen
- **Qué pasa:** Desde la Temporada 5 se sabe que el obrador es la puerta del despacho. Doña Carmen quiere esa puerta cerrada, pero sus facturas tienen que seguir llegando cada noche.
- **Qué tiene que resolver:** Escribir la regla que deja pasar solo la copia de facturas, y nada más.
- **Idea nueva:** Cortafuegos entre redes. No es «abierto o cerrado»: es decir qué máquina puede hablar con cuál, por qué puerta y para qué. Es el portero que tiene una lista.
- **Cómo se resuelve:** En la mesa, una regla: desde el obrador, hacia el disco de copias, solo el puerto de la copia. Todo lo demás entre las dos redes, cerrado.
- **La doble comprobación:** se relanza el camino del nivel 10 de la Temporada 5, que debe cortarse en el salto; y se lanza la copia de esta noche, que debe llegar.
- **Cómo acaba:** Doña Carmen: «¿Y eso es todo? ¿Una línea?» Nico: «Una línea que no existía.» Doña Carmen la copia en su libreta.

#### 18 · Recuperar sin perder el trabajo
- **Lo pide:** Sam
- **Qué pasa:** No es un ataque. Sam ha lanzado mal una actualización de precios y medio catálogo está a cero euros. Hay pedidos entrando.
- **Qué tiene que resolver:** Devolver el catálogo a como estaba, sin perder los pedidos de esta mañana.
- **Idea nueva:** Recuperar. Restaurar no es «volver a ayer»: es volver a ayer **lo que se ha roto** y conservar lo demás. Y luego comprobar que está bien, no solo que ha dejado de dar error.
- **Cómo se resuelve:** Elegir la copia buena (nivel 14). Restaurar solo la tabla de precios, no la base entera. Comprobar tres productos y que los pedidos de la mañana siguen ahí.
- **La doble comprobación:** los precios son los correctos; los pedidos de hoy existen, con su dueño y su importe.
- **Cómo acaba:** Sam: «Vale, fui yo.» Mara: «Ya. Y lo has arreglado tú.» Es la primera vez que le pasa.

#### 19 · Una regla que sirva
- **Lo pide:** Nico
- **Qué pasa:** Nadie puede estar mirando el visor todo el día. Nico quiere que avise solo cuando alguien vaya despacio, como el del nivel 7.
- **Qué tiene que resolver:** Escribir una regla de detección y ajustarla hasta que avise de lo que debe y no moleste por lo que no.
- **Idea nueva:** Detectar es elegir errores. Toda regla se equivoca de dos maneras: avisa de más o se le escapa algo. No hay regla perfecta: hay una que el equipo puede soportar.
- **Cómo se resuelve:** Primera versión: «más de cinco fallos por cuenta» → avisa de Bruno y se le escapa el lento. Segunda: «fallos en más de cinco cuentas desde un mismo origen en un día» → caza al lento y deja en paz a Bruno. El visor enseña, para cada versión, a quién habría avisado en los últimos tres días.
- **Cómo se comprueba:** La regla se evalúa sobre los fallos reales del tráfico de la partida, detecta el origen lento y no avisa por Bruno ni por la tableta compartida del bar de la estación. El jugador reconoce también **lo que se le sigue escapando**: el patrón distribuido entre orígenes.
- **Cómo acaba:** Nico la deja escrita, con una nota: «Esto no ve a quien use un origen distinto cada vez. Pendiente.» Irene: «Ese "pendiente" vale más que la regla.» Recoge sus cosas: es su último día.

**Cierre del acto.** Irene se va. Deja una hoja pegada junto al mapa de la red: *«Primero mira. Luego mira otra vez. Luego tocas. Y después, comprueba que sigues vendiendo.»* Lara: «Yo no lo habría dicho mejor.» Irene: «Tú les enseñaste a entrar. Sin eso, lo mío no lo entienden.»

### Acto V · La guardia

#### 20 · La excepción de mantenimiento
- **Lo pide:** Mara
- **Qué pasa:** Dos peticiones el mismo día. **Arturo** exige que se retire una alerta sobre su impresora de sustitución («es un falso positivo») y conservar su acceso de soporte «por contrato». **Dani** pide una excepción en el cortafuegos para poder mantener el lector desde su casa.
- **Qué tiene que resolver:** Mirar qué permite de verdad cada cosa y decidir cada una por lo que se ve.
- **Idea nueva:** Una excepción se mide por su alcance, no por quien la pide. Es dar una llave: da igual que te caiga bien; la pregunta es qué abre.
- **Cómo se resuelve:**
  - **La alerta de Arturo:** en el visor, la impresora envía cada noche a ServiBarrio el número de etiquetas impresas. No es un falso positivo: es cierto, y nadie lo sabía. Tampoco es un robo de datos de clientes. **Se mantiene la alerta y se pide por escrito qué envía.**
  - **El acceso de Arturo:** permite entrar como administrador en el lector y la impresora desde fuera. Su contrato cubre «mantenimiento de dos equipos». **Se reduce** a esos dos equipos, bajo petición y con aviso.
  - **La excepción de Dani:** lo que pide abre el lector **y** todo el obrador. Necesita solo el lector. **Se concede la mitad.**
- **Cómo se comprueba:** Cada decisión se aplica en la mesa y se comprueba con la batería doble: el mantenimiento legítimo sigue siendo posible; lo que sobra, no.
- **Cómo acaba:** Arturo: «Esto me lo ha hecho Dani, que os ha comido la cabeza.» Dani: «A mí me habéis dado la mitad.» Mara: «A los dos os he dado lo que hace falta. Ni más ni menos.» Lara apunta una línea en cada columna de Dani. Van cuatro y cuatro.

#### 21 · Guardia ensayada
- **Lo pide:** Mara
- **Qué pasa:** Idea de Lara: un ensayo. Un viernes por la mañana, con la tienda abierta, un atacante de mentira (un programa preparado por Lara) va a intentar lo que el jugador hizo en las cinco temporadas anteriores. Lo saben Mara, Lara, Nico y el aprendiz. **No lo saben Arturo ni Dani.**
- **Qué tiene que resolver:** Aguantar la mañana: detectar cada intento, decidir cuál importa, contener el que avance y mantener las cuatro luces en verde.
- **Idea nueva:** Ninguna. Es el examen del lado azul, con todo a la vez.
- **Cómo se resuelve:** El ensayo recorre, mezclado con el tráfico normal: un barrido de la red, las comillas en el buscador, el cupón repetido, un correo falso a Vera, la contraseña de fábrica y, por último, **un intento con la cuenta antigua de mantenimiento** del nivel 9. Casi todo rebota. La cuenta antigua es la única vía real que queda.
- **Cambia en cada partida:** El orden y el momento de cada intento.
- **Lo que pasa a media mañana:** suena el teléfono de Mara. Es Arturo: «Me he enterado de que tenéis un problema gordo. Tengo una solución de emergencia, con una cuota muy razonable.» Mara pone el altavoz. Nadie le había dicho nada. **Alguien se lo ha contado.**
- **Lo que pasa después:** cuando el aprendiz va a cerrar la cuenta antigua, **ya está cerrada**. Alguien la cerró hace dos minutos.
- **Cómo se comprueba:** Por la batería doble al final de la mañana: ningún intento del ensayo llegó a su objetivo, y los pedidos de Tere, de Bruno y de tres bares entraron, se pagaron y salieron.
- **Cómo acaba:** Sam: «¿Quién ha avisado a Arturo?» Nico: «¿Y quién ha cerrado la cuenta?» Lara abre el visor. «Vamos a mirarlo.»

#### 22 · El turno puede continuar
- **Lo pide:** Lara
- **Qué pasa:** Viernes por la tarde. Están todos. Dani también; no sabe por qué le han llamado.
- **Qué tiene que resolver:** Reconstruir con el visor quién hizo las dos cosas de esta mañana, y decidir en la mesa de medidas qué accesos tiene cada uno a partir de mañana.
- **Idea nueva:** La última de la saga: **las pruebas no siempre te dicen si alguien es bueno o malo. Te dicen qué hizo.** Lo demás lo decides tú, y lo decides sobre lo que se puede comprobar.
- **Cómo se resuelve:**
  1. Buscar el mensaje a Arturo: salió del móvil de Dani, conectado a la wifi de la tienda, a los cuatro minutos de empezar el ensayo.
  2. Buscar quién cerró la cuenta antigua: la misma persona, desde el mismo móvil, a los seis minutos.
  3. Colocar los dos hechos en el tablero. Los dos son ciertos. Ninguno borra al otro.
  4. En la mesa de medidas, fijar los accesos de Dani y los de Arturo viendo qué permite cada uno.
- **Cómo se comprueba:** Los dos hechos, cada uno con su registro. Y la batería doble de las medidas elegidas: lo que Dani necesita para mantener el lector sigue funcionando; lo que sirvió para avisar a Arturo (ver el estado del turno desde su móvil) ya no.
- **No hay una respuesta «correcta» sobre Dani.** El juego acepta dejarle los accesos justos o no dejarle ninguno, y explica qué consecuencia tiene cada decisión para el trabajo del lunes.
- **Cómo acaba:**
  
  Dani: «Le avisé porque me debe tres meses y solo me paga cuando le sirvo de algo. Y cerré la cuenta porque era lo que había que hacer, y porque la había dejado yo. Las dos cosas son verdad.»
  
  Silencio.
  
  Mara: «¿Cuánto te debe?» Dani se lo dice. Mara saca la servilleta. «Te lo adelanto yo. Como trabajo, con contrato y con los accesos que ha dicho el aprendiz. Así no le debes nada a nadie. Y a mí no me cuentas cómo van las cosas de los demás.»
  
  Sam: «Sabía que era de los nuestros.»
  Nico: «No lo sabías.»
  Lara: «No lo sabía nadie. Por eso lo hemos mirado.»
  
  Arturo llega a la puerta. Ha venido a por su impresora de sustitución. Mara le da un sobre: el contrato, subrayado; la fecha de fin; la lista de lo que puede tocar y cómo pedirlo. «Hasta ese día, cumplimos los dos. Después, gracias.»
  
  Arturo: «Ya me llamaréis.»
  
  Javi, desde la furgoneta, en doble fila: «¡Adiós, Arturito!»

## El cierre de la saga

Viernes, ocho de la tarde. Sam reparte zumo de pera, como al final de la Temporada 2. Esta vez hay más gente: Tere, Javi, doña Carmen con su libreta, Alba, que ha pasado a comprar y se ha quedado.

En la pared, junto al mapa de la red, hay cuatro hojas. La norma de Mara. La frase de Irene. El parte de copias de Sam, plastificado. Y una nueva, con la letra de Lara:

> *Lo que has probado, probado está. Lo que no has mirado, sigue sin saberse. Y la gente es lo que hace.*

Tere levanta el vaso. «¿Por qué brindamos?»

Mara mira el portátil encima de la caja de naranjas. Las cuatro luces están en verde.

«Porque seguimos abiertos.»

Lara, al aprendiz, aparte: «Ya no eres aprendiz. El lunes entra una persona nueva. Le he dicho que le enseñas tú.»

En el mostrador está la ficha del primer día, marcada como copia de práctica para enseñar a quien llegue; la tienda conserva el arreglo.

## Curiosidades (6)

- En el tráfico legítimo, un pedido de Alba cada semana: dos botellas de naranja.
- El primer registro del visor es de hace cuatro años: Nico encendiendo el servidor por primera vez, con el mensaje `funciona??`.
- La libreta de doña Carmen, con la regla del cortafuegos copiada a mano y subrayada.
- Un correo de Arturo en la bandeja de práctica: «SOLUCIÓN DE EMERGENCIA», enviado a cuarenta comercios a la vez, con todos en copia visible.
- El cable del lector: en el último acto, el ruido desaparece del visor. Si se busca, hay una línea de Sam: `arreglado. era el cable.`
- La canción del inventario de Sam, con una estrofa nueva.

## Reglas que conserva la implementación

- **Empieza fácil de verdad.** El Acto I no tiene ningún ataque. Un jugador que domina el lado rojo es un principiante leyendo registros.
- **Cada nivel debe poder perderse con buena intención:** bloquear de más, restaurar de más, esconder de más. El juego no castiga: enseña la luz roja y deja deshacer.
- **El tráfico legítimo tiene nombres.** Tere, Bruno, Alba, la mercería. Una falsa alarma duele más cuando es alguien a quien conoces.
- **Nada de lo que el jugador ve en el visor puede ser decorativo.** Si una línea existe, tiene causa.
- **Los ataques del tráfico son los que el jugador ejecutó.** No se introducen técnicas ofensivas nuevas en esta temporada.
- **El simulacro se anuncia como simulacro** al jugador. No se le engaña con un «incidente real» que luego resulta ser un ensayo.
- **La resolución de Dani no se puede adelantar.** Hasta el nivel 22, toda escena suya alimenta una columna u otra. Ver [PERSONAJES.md](../PERSONAJES.md).


## Decisiones de implementación y límites

**Hecho:** `services/guardia/` contiene el tráfico, el visor, las medidas y la comprobación por efectos. No ejecuta las herramientas de T1–T5 ni genera tráfico de red real: representa sus operaciones en memoria. Esta decisión mantiene la guardia local y determinista, con errores reproducibles para quien empieza.

- Los niveles se completan con elecciones vinculadas a originales abiertos y, cuando hay medidas, las dos baterías. No se evalúa texto libre. Las ayudas se piden; cierres y conclusiones se entregan después del logro.
- Cambian pedidos, direcciones, ritmo y diversidad del origen lento, cuenta comprometida, puerto de copia, variantes del correo y orden de los intentos. Las fechas narrativas y el desfase horario pertenecen al laboratorio.
- El resumen de copia es un SHA-256 completo calculado sobre contenido ficticio. El parte independiente conserva la referencia; el archivo vecino puede reflejar el mismo cambio que la copia. Se distinguen integridad y capacidad de restauración.
- El nivel 18 enseña el catálogo resultante y los pedidos de hoy con dueño, importe y estado. Una restauración total los pierde en el modelo; una parcial de precios los conserva. Se puede deshacer para experimentar sin perder el progreso ganado.
- Las luces se actualizan al cambiar medidas. Las baterías se ejecutan por separado desde la mesa: el usuario observa qué falló y tiene que repetirlas tras cualquier cambio. No se exige provocar a propósito una avería para demostrar que una medida precisa funciona.
- El simulacro es un conjunto de sucesos con reloj propio, sin cronómetro. Antes del nivel 22 no se ofrece la lista wifi ni el correo de Arturo que corroboran la atribución a Dani. Un registro de mensajería solo prueba una conexión; el correo del destinatario aporta el contenido del aviso.
- La primera conversación sobre los pagos está en el cierre del Acto I. La curiosidad de Alba aparece en su pedido del primer turno; no hay un calendario semanal interactivo.
- Las dos decisiones sobre el lector de Dani pasan: si se mantiene el permiso acotado, lo atiende Dani; si se retira, lo atiende Sam con el manual. El acceso al turno se retira en ambos casos. El mantenimiento contratado de ServiBarrio se conserva acotado hasta la fecha de fin.
- Se guardan filtros, originales abiertos, pruebas, medidas y observación del escenario al reiniciar el servicio. Exportar/importar conserva logros y cuaderno en `ug-progress/1`; la importación crea una copia histórica con escenarios nuevos, igual que las otras temporadas. Los archivos antiguos sin T6 siguen admitidos.

**Pendiente:** probar con principiantes. Los recorridos automáticos no prueban comprensión, ritmo ni afecto por los personajes. Verificación vigente en [ESTADO.md](../ESTADO.md).

**Continuidad construida:** la cuenta `servibarrio` de los equipos se habilita en la puesta en servicio posterior al fin de semana de T5 y anterior al turno de T6. Su exceso se contrasta con el contrato original y la hoja de préstamo, sin atribuirla a la web, la BD, el portal o el Día 0. El simulacro usa PRIMERBRINDIS como el caso conocido. No se une causalmente el CC comercial al phishing o al origen lento. El encargo 20 lo pide Mara al recibir ambas peticiones. La libreta de Lara tiene pistas propias por nivel.

**Interfaz construida:** original junto a la tabla de sucesos en escritorio; medidas distinguen borrador y valores aplicados, sin borrar ediciones locales al cambiar el servidor. Las dos comprobaciones y sus invalidaciones se conservan. Las notas se editan desde el control común también tras resolver.
