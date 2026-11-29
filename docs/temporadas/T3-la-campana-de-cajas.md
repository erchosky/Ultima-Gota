# Temporada 3 · La campaña de cajas

> **Documento de autor.** Contiene las soluciones. No se muestra al jugador ni se sirve desde el juego.

**Estado: hecha y jugable.** 17 niveles en cuatro actos. Semanas 3 y 4 de la historia.

## De qué va

Tere, la dueña del bar El Rincón, quiere pedir quince cajas a la semana sin llamar por teléfono. Para Mara es un ingreso fijo. Nico monta un portal de pedidos para bares en once noches. Mara, que ya ha aprendido, quiere que alguien lo mire **antes** de estrenarlo.

El portal se rompe por cosas pequeñas y verosímiles: un zumo con apóstrofo en el nombre, un cupón que Vera pasa al grupo de WhatsApp del cole, un pedido de «menos cinco cajas», un enlace de hace tres semanas. Arturo mete prisa porque le ha prometido lo mismo al bar de la plaza.

**La temporada vuelve a la web**, pero ya no se mira: se ataca una aplicación entera y después se elige cómo arreglarla.

## Qué sabe el jugador al entrar y al salir

- **Al entrar:** conviene haber hecho la Temporada 1 (peticiones, cookies) y el nivel 8 de la Temporada 2 (base64). No es obligatorio.
- **Al salir:** reconocer y explotar una inyección SQL, encontrar fallos de lógica de negocio, atacar la recuperación de cuentas y las sesiones, salirse de una carpeta, colar un archivo y encadenar dos fallos pequeños. Y para cada uno, saber cuál es el arreglo y por qué los parches habituales no bastan.

## Cómo se juega

Un navegador de práctica dentro del juego, con cinco pestañas:

- **Página:** el portal como lo ve Tere.
- **Código:** lo que envía el portal, con comentarios y campos ocultos.
- **Red:** cada petición y su respuesta, con cabeceras.
- **Cookies:** editables, con un conversor de base64.
- **Mesa:** para escribir o retocar una petición, y enviarla hasta cinco veces a la vez.

**Cómo se comprueba.** El motor reconoce la propiedad observada del nivel. Se aplica una corrección al portal y se repite el abuso y el uso legítimo. No hay entrega de códigos. Las consultas de SQLite siguen ejecutándose de verdad.

**Gorra azul.** Al cerrar el nivel, el jugador elige el arreglo entre tres opciones. Las dos incorrectas son parches que la gente pone de verdad, y cada una explica por qué no basta.

**Ayudas.** Cuatro voces en todos los niveles. El esquema del concepto parte cada ataque en piezas y explica cada una.

## Curva de dificultad

| Acto | Tipo de fallo | Dificultad |
|---|---|---|
| I · El buscador de Tere | Técnico: el texto llega a la consulta | Sube rápido; el nivel 4 es el más exigente de la temporada |
| II · El cupón del grupo del cole | De reglas: el portal funciona y aun así permite lo que no debe | Baja la técnica, sube el razonamiento |
| III · Las llaves de las cuentas | De identidad: cómo sabe la web quién eres | Media |
| IV · Albaranes y logos | De archivos, y el final sin guion | Alta al final |

## Progresión misión a misión

Escalones y estilos explicados en [TEMPORADAS.md](../TEMPORADAS.md) y [DISENO-DE-EJERCICIOS.md](../DISENO-DE-EJERCICIOS.md).

| # | Misión | Escalón | Estilo | Lo que se aprende, con su nombre |
|---|---|---|---|---|
| 01 | La comilla de Tere | 3 | Sala guiada | Un error que delata la consulta SQL |
| 02 | Lo que el buscador no enseña | 3 | Hallazgo de tienda | Inyección SQL con condición siempre cierta |
| 03 | Entrar sin llave | 3 | Hallazgo de tienda | Salto de autenticación por inyección |
| 04 | Lo que hay en las otras tablas | 4 | Hallazgo de tienda | Inyección con `UNION` y lectura del esquema |
| 05 | La hora de Nico | 4 | Repaso | Consultas preparadas; atacar un arreglo |
| 06 | Un cupón de un solo uso | 3 | Hallazgo de tienda | Fallo de lógica de negocio |
| 07 | Cajas en negativo | 4 | Hallazgo de tienda | Manipular una petición: validación solo en el cliente |
| 08 | El precio lo pone el cliente | 4 | Hallazgo de tienda | Campos ocultos y confianza en datos del cliente |
| 09 | Sin pasar por caja | 4 | Hallazgo de tienda | Saltarse un paso de un proceso |
| 10 | La última caja, dos veces | 4 | Hallazgo de tienda | Condición de carrera |
| 11 | Un número detrás de otro | 4 | Hallazgo de tienda | Token de recuperación predecible |
| 12 | El enlace de hace tres semanas | 3 | Hallazgo de tienda | Tokens sin caducidad ni un solo uso |
| 13 | La cookie que dice quién eres | 4 | Hallazgo de tienda | Sesión manipulable por el cliente |
| 14 | El albarán de al lado | 4 | Hallazgo de tienda | Salto de directorio (path traversal) |
| 15 | El filtro de Nico | 4 | Hallazgo de tienda | Evasión de un filtro que borra |
| 16 | El logo de Tere | 4 | Hallazgo de tienda | Subida de archivos con doble extensión |
| 17 | La noche de la campaña | 5 | Máquina sin guion | Revisión web sin guion: encadenar dos fallos |

## Los personajes en esta temporada

- **Tere** es la protagonista. Encuentra dos fallos sin saber informática (el número seguido y el enlace viejo) porque lleva veinte años contando una caja. Cede su última caja al bar nuevo. Mara acaba diciendo: «La próxima vez, primero se lo enseñamos a Tere.»
- **Nico** vive su peor y su mejor semana. Todo lo roto es suyo, y lo asume. Pasa de escribir «buscador: OK» a dejar pruebas escritas. En el nivel 15 pone un parche que no arregla nada y lo ve con sus ojos. En el 17 reconoce que la decisión de dejar cosas «provisionales» fue suya, aunque Arturo metiera prisa.
- **Vera** provoca el Acto II al pasar el cupón «para animar». Mara no la castiga: «No se te ocurra dejar de tener ideas.»
- **Mara** retrasa el lanzamiento un día por decisión propia y pega en la pared: «Antes de abrir: atacarlo, usarlo y que lo mire otro.»
- **Sam** y **Javi** traen los problemas del mundo físico: las cajas en negativo, el pedido repartido sin pagar, la caja prometida dos veces.
- **Lara** apunta. Su frase de la temporada: «Lo apunto como dicho, no como probado.»

### Arturo
No tiene acceso al portal. Su papel es de presión e interés:
- Pregunta toda la semana si sale el jueves (niveles 13 y 15) porque se lo ha prometido al bar de la plaza.
- Según el dueño del bar de la plaza, fue Arturo quien le contó lo del cupón (nivel 6). **Queda como dicho, no como probado.**
- Tiene un anuncio en el tablón del portal, con una anotación a boli de algún vecino.
- En el cierre llama dos veces para preguntar por qué no salió. Mara le contesta: «Cuándo sale lo decido yo.»

### Dani
**Primera aparición en persona** (final del nivel 16): viene a devolver un cable, cuenta que ya no trabaja con Arturo y se ofrece a arreglar gratis lo que instaló. Mara no acepta lo gratis. En el cierre entrega su propuesta por escrito y dice que lo del escáner «se lo mandó Arturo». Lara recuerda que su nota decía otra cosa, y lo apunta sin acusarle.

## Curiosidades ocultas

Cuatro, en cualquier nivel del portal.

| Qué es | Cómo se encuentra |
|---|---|
| El tablón del barrio | `robots.txt` lleva a `/tablon` |
| Lo que Nico se dejó escrito | Un comentario en el código de la portada |
| Hecho con prisas | Una cabecera de respuesta, en la pestaña Red |
| Quién hizo esto | `/humans.txt` |

## Coherencia que hay que mantener

El nivel 17 usa una **copia de control anterior**, etiquetada, con la cookie provisional y el filtro de albaranes. Los arreglos comprobados en 13 y 15 se conservan en la tienda; la evaluación no los deshace. Al cerrar se vuelven a comprobar sesión, búsqueda, pedido y albarán.

## Qué deja para después

- La pregunta de Nico en la última escena: si alguien llega a la página de Mara, ¿puede llegar al ordenador donde vive el portal? Es la Temporada 4.
- La propuesta de Dani, pendiente de aplicar y comprobar.
- La discrepancia entre lo que Dani escribió y lo que cuenta.

---

## Acto I · El buscador de Tere

El portal tiene un buscador de zumos. Tere lo ha usado dos veces y ya ha conseguido que dé un error. Ese error es la puerta de este acto: una caja de texto cuyo contenido llega a la base de datos sin que nadie lo revise.

### 01 · La comilla de Tere

- **Lo pide:** Tere
- **Qué pasa:** Hola, soy Tere, la del Rincón. Vuestro portal está muy bien, pero se me ha roto a la primera.
- **Qué tiene que resolver el jugador:** Compara una búsqueda normal con la del apóstrofo y comprueba después su corrección.
- **Idea nueva:** La base de datos y las consultas. Es dictar un telegrama a un empleado que copia todo lo que oye.
- **Cómo se resuelve:** Buscar «pera» (funciona) y luego un nombre con apóstrofo. La página de error enseña lo que contestó la base de datos, la consulta entera y la referencia.
- **El arreglo correcto:** Construir la consulta con huecos y pasar el texto del usuario aparte, como dato.
- **Lo que se demuestra:** Has visto la consulta por dentro.
- **Cómo acaba:** Tere: O sea, que mi apóstrofo ha roto vuestra base de datos. Me siento poderosa. Nico: No es para reírse. Si una comilla la rompe, una comilla bien puesta la dirige. Míralo, por favor.

**Comprobación construida:** prueba del efecto del encargo, aplicación del parche en esta copia y repetición de abuso y uso normal. Elegir la opción no cierra. Las lecturas históricas no dan prueba en un escenario nuevo.

### 02 · Lo que el buscador no enseña

- **Lo pide:** Nico
- **Qué pasa:** Vale, la comilla rompe la consulta. Lo que me quita el sueño es otra cosa.
- **Qué tiene que resolver el jugador:** Comprueba si el buscador puede enseñar el producto retirado y cierra ese acceso sin romper las búsquedas.
- **Idea nueva:** Inyección SQL. Es añadir una frase al final de una orden escrita por otro: «Entregar el paquete solo a los de la lista… o bien a cualquiera».
- **Cómo se resuelve:** Escribir en el buscador un texto que cierre la comilla, añada una condición siempre cierta y termine en comentario: `' OR 1=1 -- `. Aparece el producto retirado con su nota.
- **Cambia en cada partida:** El nombre del producto retirado.
- **El arreglo correcto:** Que la consulta se prepare con un hueco para el texto, y que la cuenta de la web no pueda leer tablas que no necesita.
- **Lo que se demuestra:** Has cambiado la pregunta que el portal le hacía a su base de datos.
- **Cómo acaba:** Nico: Ahí está el lote retirado, con la nota de Mara y todo. Qué vergüenza. Mara: Vergüenza ninguna; para eso lo estamos mirando antes de abrir. ¿Y lo de entrar con contraseña usa el mismo sistema, Nico? Nico: …

**Comprobación construida:** prueba del efecto del encargo, aplicación del parche en esta copia y repetición de abuso y uso normal. Elegir la opción no cierra. Las lecturas históricas no dan prueba en un escenario nuevo.

### 03 · Entrar sin llave

- **Lo pide:** Mara
- **Qué pasa:** Nico me acaba de confesar que la pantalla de entrar está hecha «igual que el buscador». Yo tengo una cuenta de gerencia en ese portal, con los márgenes y las cuentas de todos los bares.
- **Qué tiene que resolver el jugador:** Demuestra el acceso a gerencia sin su contraseña y protege la entrada conservando la cuenta de Tere.
- **Idea nueva:** Saltarse un inicio de sesión. Es un control con dos preguntas: «¿nombre?» y «¿santo y seña?».
- **Cómo se resuelve:** En el campo de usuario: `mara' -- ` y cualquier contraseña. Con la condición siempre cierta se entra como Tere, que es la primera fila: hay que elegir la cuenta.
- **El arreglo correcto:** Preparar la consulta y comparar la contraseña con un resumen guardado, no pegando textos.
- **Lo que se demuestra:** Has entrado como Mara sin su contraseña.
- **Cómo acaba:** Mara: Ya. O sea, que mi contraseña daba igual. Nico, no te voy a decir nada porque te lo estás diciendo tú solo. Lara: Queda la pregunta fea: ¿qué más hay en esa base de datos que se pueda leer desde el buscador?

**Comprobación construida:** prueba del efecto del encargo, aplicación del parche en esta copia y repetición de abuso y uso normal. Elegir la opción no cierra. Las lecturas históricas no dan prueba en un escenario nuevo.

### 04 · Lo que hay en las otras tablas

- **Lo pide:** Lara
- **Qué pasa:** Hasta ahora has hecho hablar a la tabla de productos. Una base de datos tiene muchas tablas, y la web usa la misma conexión para todas.
- **Qué tiene que resolver el jugador:** Investiga qué puede leer el buscador fuera del catálogo y comprueba la consulta corregida.
- **Idea nueva:** Unir resultados de otra tabla. Es grapar una hoja de otro archivador detrás del informe que te dejan consultar.
- **Cómo se resuelve:** Tres pasos leyendo los errores: averiguar que el buscador devuelve tres columnas; `' UNION SELECT name, sql, 1 FROM sqlite_master -- ` para ver las tablas; `' UNION SELECT texto, 1, 1 FROM <tabla> -- ` para leer los apuntes.
- **Cambia en cada partida:** El nombre de la tabla de apuntes.
- **El arreglo correcto:** Preparar la consulta del buscador.
- **Lo que se demuestra:** Has leído una tabla que el portal nunca enseña, usando como ventana un buscador de zumos.
- **Cómo acaba:** Lara: Ese era el apunte. Mara, tus márgenes se podían leer desde la caja de «buscar zumos». Mara: Nico, ¿cuánto tardas en arreglarlo? Nico: El buscador, una hora. Lo de separar permisos, un fin de semana. Mara: Pues empieza por la hora.

**Comprobación construida:** prueba del efecto del encargo, aplicación del parche en esta copia y repetición de abuso y uso normal. Elegir la opción no cierra. Las lecturas históricas no dan prueba en un escenario nuevo.

### 05 · La hora de Nico

- **Lo pide:** Nico
- **Qué pasa:** Hecho. He cambiado el buscador: ahora la consulta lleva un hueco y lo que escribe la gente se pasa aparte.
- **Qué tiene que resolver el jugador:** Ataca el buscador preparado y conserva la búsqueda del zumo con apóstrofo.
- **Idea nueva:** Consultas preparadas. Es un impreso con casillas: escribas lo que escribas en la casilla «nombre», es un nombre.
- **Cómo se resuelve:** Probar aquí los ataques de los niveles 2 y 4 (deben dar cero resultados, sin error) y después buscar `d'estiu`: ahora sale el zumo y su nota lleva la verificación. Sin atacar antes, la verificación no aparece.
- **El arreglo correcto:** Cuando el ataque ya no funciona y el uso normal sigue funcionando, y ambas cosas se han comprobado.
- **Lo que se demuestra:** Has hecho lo que se llama una prueba de regresión: comprobar que el ataque ya no funciona y que el uso legítimo sí.
- **Cómo acaba:** Tere: ¡Ya me sale el d'estiu! Pues ahora que funciona, apuntadme quince cajas. Vera: Te hago un descuento de bienvenida, que tenemos un cupón para bares nuevos. Lo he pasado también por el grupo del cole, para animar. Mara: ¿Por qué grupo?

**Cierre del acto · Acto I completado · El buscador de Tere**

> Nico ha borrado de la pizarra «buscador: OK» y ha escrito debajo «buscador: OK (ahora sí)».  
> Lara: Una caja de texto. De ahí salieron un lote retirado, la cuenta de Mara y sus apuntes.  
> Mara: ¿Y cuántas cajas de texto tiene el portal?  
> Nico: …Bastantes.  
> Vera: Perdonad, ¿el cupón PRIMERBRINDIS se podía usar más de una vez? Es que me están escribiendo unas madres del cole.  

*Lo aprendido:* Reconocer que un texto del usuario llega a una consulta; Cambiar una condición con inyección SQL; Saltarse un inicio de sesión eligiendo la cuenta; Leer otras tablas con UNION y el índice de la base de datos; Comprobar un arreglo atacándolo y usándolo.

*Lo siguiente:* El buscador ya aguanta. El siguiente acto no tiene nada que ver con comillas: el portal hace bien las consultas y mal las cuentas. Empieza con un cupón que ha llegado a un grupo de WhatsApp.


**Comprobación construida:** prueba del efecto del encargo, aplicación del parche en esta copia y repetición de abuso y uso normal. Elegir la opción no cierra. Las lecturas históricas no dan prueba en un escenario nuevo.

## Acto II · El cupón del grupo del cole

Vera pasó el cupón PRIMERBRINDIS a un grupo de WhatsApp de madres y padres «para animar». Esta mañana hay pedidos que no cuadran. Aquí no hay comillas ni consultas rotas: el portal hace exactamente lo que se le pide. El problema es lo que se deja pedir.

### 06 · Un cupón de un solo uso

- **Lo pide:** Vera
- **Qué pasa:** A ver cómo lo cuento. El cupón PRIMERBRINDIS es un diez por ciento para el primer pedido de un bar, una sola vez.
- **Qué tiene que resolver el jugador:** Comprueba el cupón repetido en un pedido y conserva un único descuento legítimo.
- **Idea nueva:** Fallos de lógica de negocio. Es el vale de «un café gratis» que el camarero no se queda al cobrarte.
- **Cómo se resuelve:** Añadir zumos hasta pasar de 20 €, aplicar `PRIMERBRINDIS` dos veces, hacer el pedido, pagar y confirmar.
- **El arreglo correcto:** En el servidor: al aplicar el cupón, comprobar y apuntar que ese pedido y esa cuenta ya lo han usado.
- **Lo que se demuestra:** El cupón se aplicaba cada vez que llegaba la petición.
- **Cómo acaba:** Vera: O sea, que no era el móvil lento. Bueno, sí era el móvil lento, pero además el cupón se dejaba. Mara: ¿Cuántos pedidos así hay? Vera: Once. Uno es del bar de la plaza; el dueño dice que lo de darle varias veces se lo comentó Arturo, que anda vendiéndole cosas. Lara: Eso es lo que dice el dueño. Lo apunto como dicho, no como probado. Mara: Los once se respetan, que el error es nuestro. Y se arregla hoy.

**Comprobación construida:** prueba del efecto del encargo, aplicación del parche en esta copia y repetición de abuso y uso normal. Elegir la opción no cierra. Las lecturas históricas no dan prueba en un escenario nuevo.

### 07 · Cajas en negativo

- **Lo pide:** Sam
- **Qué pasa:** Me ha llegado al almacén un pedido que dice «menos cinco cajas de limón». Yo he preparado cajas toda la vida y nunca he preparado menos cinco.
- **Qué tiene que resolver el jugador:** Prueba una cantidad fuera del desplegable y protege el pedido sin impedir una cantidad normal.
- **Idea nueva:** Lo que el formulario limita y lo que el servidor acepta. El cartel de «máximo dos unidades por cliente» en una estantería no impide nada.
- **Cómo se resuelve:** Añadir un zumo normal, ver la petición en Red, llevarla a la Mesa y cambiar `cantidad` por un número negativo. Completar el pedido.
- **El arreglo correcto:** Que el servidor rechace cualquier cantidad que no sea un entero entre 1 y 20.
- **Lo que se demuestra:** Has enviado una cantidad que el formulario no ofrecía y el servidor la ha aceptado sin rechistar.
- **Cómo acaba:** Sam: Entonces no tengo que mandarle cinco cajas a nadie ni esperar que me las traigan. Menos mal. Mara: No. Pero casi le pagamos por pedir. Nico: Lo valido en el servidor ahora mismo. Tere: Oye, una pregunta inocente: ¿el precio también va en esa petición?

**Comprobación construida:** prueba del efecto del encargo, aplicación del parche en esta copia y repetición de abuso y uso normal. Elegir la opción no cierra. Las lecturas históricas no dan prueba en un escenario nuevo.

### 08 · El precio lo pone el cliente

- **Lo pide:** Tere
- **Qué pasa:** Lo pregunté medio en broma y Nico se ha puesto blanco. Resulta que cuando añado un zumo a la cesta, mi navegador le manda al portal el número del zumo, la cantidad… y el precio.
- **Qué tiene que resolver el jugador:** Contrasta el precio enviado con el que se cobra y consigue que mande el catálogo.
- **Idea nueva:** Campos ocultos y datos que no debería enviar el cliente. Es un restaurante donde el cliente lleva a la caja un papel con lo que ha tomado y lo que cuesta, escrito por él mismo.
- **Cómo se resuelve:** Ver en Código el campo oculto `precio` del formulario. Añadir un zumo, llevar la petición a la Mesa y bajar ese importe. Completar el pedido.
- **El arreglo correcto:** Ignorarlo y tomar el precio de su base de datos a partir del producto.
- **Lo que se demuestra:** El portal cobraba el precio que venía en la petición.
- **Cómo acaba:** Tere: Pues ya está: he comprado zumo de mango a un céntimo. Devolvedme el céntimo, que yo no quiero líos. Nico: El precio sale de la base de datos desde ya. Javi: Una cosita… A mí hoy me ha salido para repartir un pedido que pone «sin pagar».

**Comprobación construida:** prueba del efecto del encargo, aplicación del parche en esta copia y repetición de abuso y uso normal. Elegir la opción no cierra. Las lecturas históricas no dan prueba en un escenario nuevo.

### 09 · Sin pasar por caja

- **Lo pide:** Javi
- **Qué pasa:** Soy Javi. Esta mañana me ha salido en la PDA un pedido confirmado, listo para repartir, y abajo en pequeñito pone «estado del pago: pendiente».
- **Qué tiene que resolver el jugador:** Comprueba si se confirma sin pagar; corrígelo y completa un pedido pagado.
- **Idea nueva:** Pasos que se pueden saltar. Es un edificio con la caja en la planta baja y el almacén en la primera.
- **Cómo se resuelve:** Hacer el pedido y llegar al pago, que falla. Deducir del patrón de direcciones el último paso y enviar `POST /pedido/confirmar` desde la Mesa.
- **El arreglo correcto:** Haciendo que «confirmar» compruebe en el servidor que el pedido está pagado.
- **Lo que se demuestra:** Has confirmado un pedido sin pagarlo pidiendo directamente el último paso.
- **Cómo acaba:** Javi: Entonces he repartido zumo gratis. Mara: Has repartido lo que el portal te dijo. La culpa no es de quien reparte. Sam: Hablando de repartir: la última caja de Mezcla de verano se la he prometido a dos bares a la vez. No sé cómo ha pasado.

**Comprobación construida:** prueba del efecto del encargo, aplicación del parche en esta copia y repetición de abuso y uso normal. Elegir la opción no cierra. Las lecturas históricas no dan prueba en un escenario nuevo.

### 10 · La última caja, dos veces

- **Lo pide:** Sam
- **Qué pasa:** Quedaba una caja de Mezcla de verano, la última de la temporada. Una.
- **Qué tiene que resolver el jugador:** Contrasta las reservas simultáneas y conserva una sola para la última caja.
- **Idea nueva:** Condiciones de carrera. Es la última barra de pan y dos dependientes.
- **Cómo se resuelve:** Reservar una vez y repetir: la segunda falla. Reiniciar el portal, llevar `POST /lote/reservar` a la Mesa y enviarlo dos veces a la vez.
- **El arreglo correcto:** Haciendo que comprobar y descontar sean una única operación que solo tiene éxito si aún queda.
- **Lo que se demuestra:** De una en una, el portal se comportaba bien.
- **Cómo acaba:** Sam: Entonces no me equivoqué yo. Qué alivio. Pero tengo una caja y dos bares. Tere: Dásela al de la plaza, que lleva menos tiempo de cliente y hay que cuidarlo. A mí me apuntas la primera del año que viene. Mara: Tere, eres mejor clienta de lo que nos merecemos.

**Cierre del acto · Acto II completado · El cupón del grupo del cole**

> Mara ha hecho cuentas en una servilleta: once pedidos con el cupón repetido, uno en negativo, un mango a un céntimo, un reparto sin cobrar y una caja prometida dos veces.  
> Mara: Ciento cuarenta euros. Barato para lo que hemos aprendido.  
> Vera: Lo del grupo del cole fue idea mía.  
> Mara: Y gracias a eso lo hemos visto con once pedidos y no con mil. No se te ocurra dejar de tener ideas.  
> Nico: Ningún fallo de estos daba error. El portal hacía lo que yo le escribí. Lo que no escribí fueron las reglas.  

*Lo aprendido:* Buscar reglas de negocio que nadie comprueba; Distinguir lo que limita la página de lo que valida el servidor; Encontrar campos ocultos y datos que no debería decidir el cliente; Pedir un paso fuera de orden; Provocar una condición de carrera enviando peticiones a la vez.

*Lo siguiente:* Las cuentas de la tienda ya cuadran. Faltan las otras cuentas: las de usuario. Tere ha olvidado su contraseña por tercera vez este mes y el enlace para recuperarla tiene un número que le suena demasiado.


**Comprobación construida:** prueba del efecto del encargo, aplicación del parche en esta copia y repetición de abuso y uso normal. Elegir la opción no cierra. Las lecturas históricas no dan prueba en un escenario nuevo.

## Acto III · Las llaves de las cuentas

Tere olvida su contraseña a menudo, así que conoce bien el sistema para recuperarla. Demasiado bien: ha notado cosas. Este acto va de cómo una web decide quién eres cuando no puedes enseñarle la contraseña.

### 11 · Un número detrás de otro

- **Lo pide:** Tere
- **Qué pasa:** Otra vez yo. Se me ha olvidado la contraseña tres veces este mes, que con el bar no doy abasto.
- **Qué tiene que resolver el jugador:** Investiga el patrón de los enlaces de recuperación y comprueba que la corrección conserva la recuperación de Tere.
- **Idea nueva:** Enlaces de recuperación adivinables. Es el número de la consigna de una estación.
- **Cómo se resuelve:** Pedir un enlace para `tere` y leer su número en el correo de práctica. Pedir otro para `mara`. Abrir la dirección del enlace con el número siguiente, poner una contraseña y entrar.
- **Cambia en cada partida:** El número de partida del contador.
- **El arreglo correcto:** Largo y generado al azar, sin relación con el usuario, la hora ni el token anterior.
- **Lo que se demuestra:** Has cambiado la contraseña de Mara sin leer su correo: te bastó con pedir un enlace para ti, ver el patrón y calcular el siguiente.
- **Cómo acaba:** Tere: Mi sobrina tenía razón. Le voy a invitar a un zumo. Mara: Y yo otro. Nico, ¿eso lo puedes cambiar ya? Nico: Ya. Ahora son dieciséis letras al azar. Tere: Pues otra cosa: tengo en el correo un enlace de hace tres semanas. ¿Ese lo tiro?

**Comprobación construida:** prueba del efecto del encargo, aplicación del parche en esta copia y repetición de abuso y uso normal. Elegir la opción no cierra. Las lecturas históricas no dan prueba en un escenario nuevo.

### 12 · El enlace de hace tres semanas

- **Lo pide:** Tere
- **Qué pasa:** Lo del número ya está arreglado, dice Nico. Pero yo tengo en el correo del bar un enlace de recuperación de hace veintiún días.
- **Qué tiene que resolver el jugador:** Prueba el enlace antiguo usado y comprueba un enlace nuevo tras corregirlo.
- **Idea nueva:** Caducidad y un solo uso. Es la tarjeta de una habitación de hotel.
- **Cómo se resuelve:** Abrir el correo de práctica, usar el enlace de hace 21 días (ya usado), cambiar la contraseña y entrar como Tere. El panel muestra el aviso.
- **El arreglo correcto:** Servir una sola vez y caducar en pocos minutos.
- **Lo que se demuestra:** Un enlace de hace tres semanas, ya usado, seguía cambiando la contraseña.
- **Cómo acaba:** Tere: Pues sí que servía. Menos mal que lo he preguntado. Voy a cambiar también la contraseña del correo del bar, que la sabe hasta el del pan. Lara: Eso es lo más sensato que se ha dicho hoy. Y otra cosa: que Quique se fuera enfadado, o que alguien le haya visto tomando algo con Arturo, no prueba nada de Quique. Lo que hemos probado es que el enlace servía. Nico: Caducan a los quince minutos desde ya. Queda una cosa que no me gusta de cómo recuerda el portal quién ha entrado.

**Comprobación construida:** prueba del efecto del encargo, aplicación del parche en esta copia y repetición de abuso y uso normal. Elegir la opción no cierra. Las lecturas históricas no dan prueba en un escenario nuevo.

### 13 · La cookie que dice quién eres

- **Lo pide:** Nico
- **Qué pasa:** Te cuento lo que no me gusta. Cuando alguien entra en el portal, tiene que quedar apuntado quién es para las páginas siguientes.
- **Qué tiene que resolver el jugador:** Comprueba si cambiar la cookie cambia de cuenta; protege la sesión y conserva la de Tere.
- **Idea nueva:** Sesiones que el cliente puede fabricar. Es la pulsera de un festival.
- **Cómo se resuelve:** Entrar como `tere`. En Cookies, decodificar `cuenta` con el conversor, codificar `mara`, sustituir el valor y pedir `/panel`.
- **El arreglo correcto:** Con una cookie que lleve un valor al azar y una lista en el servidor que diga de quién es.
- **Lo que se demuestra:** Te has convertido en Mara cambiando una cookie.
- **Cómo acaba:** Nico: «Ahora la sesión está en el servidor y la cookie ya no decide quién eres. He guardado las dos pruebas». Arturo pregunta otra vez si sale el jueves. Mara: «Sale cuando funcione, Arturo». Lara: «Quedan los archivos. Revisémoslos igual». 

**Cierre del acto · Acto III completado · Las llaves de las cuentas**

> Tere ha venido a recoger las cajas en persona y se ha quedado a un zumo.  
> Tere: Entonces lo del número seguido lo vi yo, y lo del enlace viejo también.  
> Lara: Las dos cosas. Sin saber nada de informática.  
> Tere: Mujer, llevo veinte años contando la caja. Cuando algo sigue un orden, se nota.  
> Mara: Nico, apúntalo: la próxima vez que estrenemos algo, primero se lo enseñamos a Tere.  

*Lo aprendido:* Detectar tokens que siguen un patrón; Comprobar caducidad y un solo uso; Leer y modificar cookies de sesión; Distinguir un identificador al azar de un dato que el cliente puede escribir.

*Lo siguiente:* Quedan los archivos: los albaranes que el portal deja descargar y el logo que cada bar puede subir. El último nivel de la temporada no tendrá guion.


**Comprobación construida:** prueba del efecto del encargo, aplicación del parche en esta copia y repetición de abuso y uso normal. Elegir la opción no cierra. Las lecturas históricas no dan prueba en un escenario nuevo.

## Acto IV · Albaranes y logos

El portal deja descargar albaranes y subir el logo del bar. Son las dos únicas partes que tocan archivos del servidor. Esta noche se lanza la campaña de cajas, y el último encargo es de Mara: entrar como entraría un desconocido.

### 14 · El albarán de al lado

- **Lo pide:** Javi
- **Qué pasa:** Javi otra vez. En la PDA abro los albaranes desde el portal.
- **Qué tiene que resolver el jugador:** Comprueba qué archivos permite pedir la página de albaranes y conserva solo los autorizados.
- **Idea nueva:** Salirse de la carpeta. Pides en un archivo municipal «la carpeta 12 del armario B».
- **Cómo se resuelve:** Leer las notas de Nico en la lista de albaranes y pedir `/albaran?doc=../config/<archivo>`.
- **Cambia en cada partida:** El nombre del archivo de configuración.
- **El arreglo correcto:** Que el portal acepte un número de albarán y busque él el archivo, comprobando que pertenece a ese bar.
- **Lo que se demuestra:** Has pedido un archivo de fuera de la carpeta de albaranes y el portal te lo ha servido.
- **Cómo acaba:** Javi: Vaya. Y yo que pensaba que me había equivocado al escribir. Nico: Te equivocaste bien. Lo arreglo: voy a quitar los «punto punto barra» de lo que llegue. Lara: Nico… Nico: ¿Qué? Lara: Nada. Hazlo y lo probamos.

**Comprobación construida:** prueba del efecto del encargo, aplicación del parche en esta copia y repetición de abuso y uso normal. Elegir la opción no cierra. Las lecturas históricas no dan prueba en un escenario nuevo.

### 15 · El filtro de Nico

- **Lo pide:** Lara
- **Qué pasa:** Nico ha arreglado lo de los albaranes en diez minutos. Le he preguntado cómo y me ha dicho: «borro los punto-punto-barra de lo que llega y listo».
- **Qué tiene que resolver el jugador:** Vuelve a atacar el filtro provisional y comprueba una regla que conserve los albaranes válidos.
- **Idea nueva:** Por qué fallan los filtros que borran. Es tachar en una carta la palabra «pasa».
- **Cómo se resuelve:** El filtro borra `../` una vez. Pedir `/albaran?doc=....//config/<archivo>`: al borrar el trozo del medio queda `../`.
- **Cambia en cada partida:** El nombre del archivo de configuración.
- **El arreglo correcto:** Que hay que aceptar solo lo que encaja con un formato conocido y rechazar todo lo demás.
- **Lo que se demuestra:** El filtro borraba «../» una sola vez, y lo que quedaba se recomponía en otro «../».
- **Cómo acaba:** Nico: «Borrar no era arreglar. Ahora rechazo lo que no sea un albarán permitido y Tere sigue descargando el suyo». Lara guarda las pruebas. Arturo espera en el mostrador para preguntar por el jueves. Mara no deja el informe. Vera: «Queda el logo de Tere». 

**Comprobación construida:** prueba del efecto del encargo, aplicación del parche en esta copia y repetición de abuso y uso normal. Elegir la opción no cierra. Las lecturas históricas no dan prueba en un escenario nuevo.

### 16 · El logo de Tere

- **Lo pide:** Tere
- **Qué pasa:** ¡Que ya puedo subir el logo del bar para que salga en los albaranes! Me lo hizo mi sobrina.
- **Qué tiene que resolver el jugador:** Contrasta qué tipo de contenido entrega el logo y protege la subida conservando el logo de Tere.
- **Idea nueva:** Subir archivos. Es un guardarropa que acepta «solo abrigos» y lo comprueba leyendo la etiqueta que el propio cliente ha cosido.
- **Cómo se resuelve:** Subir un nombre que contenga `.png` y termine en otra extensión, como `logo.png.html`. El portal lo acepta y lo entrega como página.
- **El arreglo correcto:** Comprobando el contenido, guardándolo con un nombre elegido por el servidor y entregándolo siempre como imagen.
- **Lo que se demuestra:** El portal aceptó el archivo porque su nombre contenía «.png» y luego lo entregó según su extensión final, que no era de imagen.
- **Cómo acaba:** Tere: «La pegatina era el nombre. Mi logo bueno sigue viéndose, que eso también quiero comprobarlo.» Llaman a la puerta. Sam reconoce al chico que instalaba con Arturo. Dani ha venido a devolver un cable; Lara le pide que espere a terminar la revisión.

**Comprobación construida:** prueba del efecto del encargo, aplicación del parche en esta copia y repetición de abuso y uso normal. Elegir la opción no cierra. Las lecturas históricas no dan prueba en un escenario nuevo.

### 17 · La noche de la campaña

- **Lo pide:** Mara
- **Qué pasa:** Son las seis de la tarde. A las nueve mandamos el correo a cuarenta bares con la campaña de cajas.
- **Qué tiene que resolver el jugador:** Encadena los hallazgos de esta copia anterior, alcanza la preparación de campaña y verifica sus correcciones.
- **Idea nueva:** Revisión sin guion. Es la última vuelta del encargado antes de cerrar el local: no mira «si hay algo raro», repasa puerta por puerta, ventana por ventana, en el mismo orden de siempre.
- **Cómo se resuelve:** Casi todo resiste. El filtro de albaranes sigue siendo el flojo: con él se lee la configuración, que dice que la sesión es `base64(usuario)` y cuál es el usuario de gerencia. Se fabrica la cookie y se abre `/panel/campana`.
- **Cambia en cada partida:** El archivo de configuración y el usuario de gerencia.
- **El arreglo correcto:** Que cada arreglo deje una prueba automática y que alguien distinto del autor revise antes de publicar.
- **Lo que se demuestra:** Has encontrado el camino que quedaba: un arreglo antiguo y flojo en los albaranes te dio el archivo de configuración; ese archivo decía cómo se construía la sesión y cuál era la cuenta de gerencia; con eso fabricaste la cookie.
- **Cómo acaba:** Mara: «La copia nos enseña por qué no valía el provisional. La versión corregida ya tiene las dos pruebas. Mañana sale el correo con ellas guardadas.»

**Cierre del acto · Temporada 3 completada · La campaña de cajas**

> Al día siguiente, a las nueve y cuarto de la mañana, sale el correo a los cuarenta bares.  
> Vera: Ya hay seis pedidos. Todos pagados. Ninguno en negativo.  
> Tere: El mío el primero, que conste. Y con el logo.  
> Mara ha pegado en la pared, al lado del mapa de la red, una hoja nueva: «Antes de abrir: atacarlo, usarlo y que lo mire otro».  
> Arturo ha llamado dos veces para preguntar por qué no salió anoche: se lo había prometido al bar de la plaza.  
> Mara: Sale cuando está comprobado. Y cuándo sale lo decido yo, Arturo.  
> Dani ha dejado por escrito qué cambiaría en el lector y en la impresora. Tiene sentido. También dice que la carpeta del escáner sin clave «se lo mandó Arturo».  
> Lara: En la nota que dejó dentro de esa carpeta lo contaba de otra manera. No digo que mienta. Lo apunto: una cosa es lo que propone, que se puede comprobar, y otra lo que cuenta.  
> Nico: Oye, Mara. Lo de anoche, lo de que alguien llegara a tu página… ¿Y si se puede llegar desde ahí al ordenador donde está el portal?  
> Lara: Esa es otra pregunta. Y otra temporada.  

*Lo aprendido:* Leer archivos fuera de la carpeta prevista; Saltar un filtro que borra en lugar de validar; Encontrar la diferencia entre lo que se comprueba y lo que se entrega al subir archivos; Encadenar dos fallos pequeños en una revisión sin guion; Elegir el arreglo de cada fallo y saber por qué los otros no bastan.

*Lo siguiente:* La próxima temporada cruza la puerta del obrador: qué pasa cuando un fallo de la web permite llegar a la máquina que hay detrás. Está disponible desde el menú de temporadas.

**Comprobación construida:** prueba del efecto del encargo, aplicación del parche en esta copia y repetición de abuso y uso normal. Elegir la opción no cierra. Las lecturas históricas no dan prueba en un escenario nuevo.

## Archivos

- Contenido: `content/es/season-3/act-1.json` … `act-4.json` y `curiosities.json`.
- Motor: `services/portal/portal.ts`.
- Navegador de práctica: `apps/classroom/src/WebLab.tsx`.
- API: `services/classroom-api/season-three.ts`.
- Pruebas: `tests/scenario-validation/season-three.test.ts`.

**Límites:** los parches operan sobre el modelo del portal. La subida es textual, no procesa imágenes ni ejecuta archivos. El escenario y el navegador de práctica se reanudan localmente; una importación conserva logros y cuaderno con datos operativos nuevos.
