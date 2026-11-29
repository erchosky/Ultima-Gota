# Temporada 2 · Fuera del navegador

> **Documento de autor.** Contiene las soluciones. No se muestra al jugador ni se sirve desde el juego.

**Estado: hecha y jugable.** 22 niveles en cuatro actos. Días 7 a 14 de la historia.

## De qué va

La revisión de la web ha ido bien y Mara se fía. Nico le abre al aprendiz una cuenta en una copia de los ordenadores de la trastienda. Ya no hay ventanas ni botones: hay una terminal.

A lo largo de la temporada no ocurre **ni un solo ataque**. Ocurren cuatro despistes (un programa atascado, un servidor de pruebas olvidado, un ajuste sin devolver, un disco desenchufado), un corte de luz que lo desordena todo y, al final, se comprueba qué puertas de la tienda se abren sin llave. Casi todas las que se abren las dejó así Arturo o alguien que trabajaba para él.

**Aquí empieza el camino hacia una certificación de iniciación en pruebas de intrusión:** Linux, redes, descubrimiento, enumeración y primeros accesos. Dentro del juego no se nombra ninguna certificación.

## Qué sabe el jugador al entrar y al salir

- **Al entrar:** no hace falta haber jugado la Temporada 1. Puede no haber visto nunca una terminal.
- **Al salir:** moverse por un sistema de archivos, filtrar registros, leer permisos, ver procesos y puertos, entender direcciones y nombres en una red, descubrir equipos, escanear puertos, identificar servicios y versiones, y probar accesos anónimos, de fábrica y reutilizados. El último nivel lo junta todo sin guion.

## Cómo se juega

Una terminal dentro del juego. Se escribe una orden y la máquina responde. A la derecha, las órdenes que pueden hacer falta.

**Cómo se comprueba.** Los niveles 1–7 y 9–16 contrastan datos concretos con las fuentes consultadas. Del 18 al 22 se reconoce el acceso o la lectura. Solo 8 (token codificado) y 17 (serie) conservan entrega de clave. El cuaderno nunca bloquea.

**La guía baja poco a poco:**
- Niveles 1–3: pasos escritos por Lara.
- Niveles 4–8: tres pistas; la última da la orden exacta.
- Niveles 9–22: cuatro voces (quien estaba allí, Nico, la libreta de Lara, Lara). Ninguna dicta la orden, y tampoco podría: los datos son los de cada partida.

**Órdenes que aparecen por actos.** Las de red no existen en el Acto I (`nmap` responde «orden no encontrada»): llegan cuando la historia las necesita.

**Tropiezos de principiante.** Quien escribe `LS`, `cd..`, `cat bienvenida` o el nombre de un archivo sin orden recibe, debajo del error habitual, una línea «Pista:» con la regla que ha fallado (minúsculas, espacio, nombre entero). No da la respuesta: manda a mirar `ls` o a usar Tab. La terminal compartida de T4 y T5 se comporta igual.

## Curva de dificultad

| Acto | Pregunta | Dificultad |
|---|---|---|
| I · La trastienda | ¿Qué hay guardado en una máquina? | Una orden por nivel, muy guiado |
| II · Lo que está encendido | ¿Qué está en marcha? | Hay que comparar varias opciones y elegir |
| III · El mapa de la red | ¿Qué más hay y qué ofrece? | Dos o tres órdenes encadenadas |
| IV · Puertas abiertas | ¿Qué se abre sin llave? | Cadenas de cuatro o más pasos; el último, sin guion |

## Progresión misión a misión

Escalones y estilos explicados en [TEMPORADAS.md](../TEMPORADAS.md) y [DISENO-DE-EJERCICIOS.md](../DISENO-DE-EJERCICIOS.md).

| # | Misión | Escalón | Estilo | Lo que se aprende, con su nombre |
|---|---|---|---|---|
| 01 | Primera vez en la trastienda | 1 | Nivel de wargame | Orientarse: `pwd`, `ls`, `cat` |
| 02 | La lista que Sam no encuentra | 1 | Nivel de wargame | Carpetas y rutas |
| 03 | Archivos que no se ven | 1 | Nivel de wargame | Archivos ocultos y opciones de una orden |
| 04 | Una aguja en el registro | 2 | Nivel de wargame | Filtrar un registro con `grep` |
| 05 | ¿Dónde está la copia? | 2 | Nivel de wargame | Buscar archivos por nombre: `find` |
| 06 | Quién puede leer qué | 2 | Nivel de wargame | Permisos: dueño, grupo y los demás |
| 07 | Contar para entender | 2 | Nivel de wargame | Tuberías: cortar, ordenar y contar |
| 08 | No es un cifrado | 2 | Nivel de wargame | Codificación base64 frente a cifrado |
| 09 | El ordenador que va a pedales | 3 | Nivel de wargame | Procesos |
| 10 | Ventanillas que dan a la calle | 3 | Nivel de wargame | Puertos y a quién atiende un servicio |
| 11 | El cartel de pruebas | 3 | Nivel de wargame | Variables de entorno y archivos `.env` |
| 12 | Las tres y diez de la madrugada | 3 | Nivel de wargame | Tareas programadas (cron) |
| 13 | ¿Dónde estoy? | 3 | Sala guiada | Dirección IP y puerta de enlace |
| 14 | Pasar lista | 4 | Nivel de wargame | Descubrimiento de equipos en una red |
| 15 | El enlace que ya no lleva a ningún sitio | 4 | Nivel de wargame | Resolución de nombres: archivo local frente a DNS |
| 16 | Llamar a todas las puertas | 4 | Nivel de wargame | Escaneo completo de puertos |
| 17 | ¿Quién vive detrás de la puerta? | 4 | Nivel de wargame | Enumeración de servicios y versiones; cabeceras |
| 18 | El buzón sin llave | 4 | Hallazgo de tienda | Acceso anónimo por FTP |
| 19 | La carpeta del escáner | 4 | Hallazgo de tienda | Carpetas compartidas con acceso de invitado (SMB) |
| 20 | La contraseña que venía en la caja | 4 | Hallazgo de tienda | Credenciales por defecto |
| 21 | La de siempre | 4 | Hallazgo de tienda | Reutilización de contraseñas y acceso por SSH |
| 22 | El aparato que nadie compró | 5 | Máquina sin guion | Evaluación completa: descubrir, enumerar, entrar, mirar |

## Los personajes en esta temporada

- **Sam** es el corazón. Confiesa tres despistes (el disco, el repetidor, la contraseña «de siempre») sin drama, y de cada uno sale aprendiendo algo. Termina pidiéndole a Lara un gestor de contraseñas.
- **Nico** descubre lo que tenía encendido sin acordarse. Empieza a apuntar las cosas: el mapa de la red acaba en la pared.
- **Mara** pregunta al cerrar el Acto II: «Entonces, ¿nos han atacado o no?». La respuesta, «no, cuatro despistes», es el tono de toda la temporada.
- **Lara** se retira un paso: del nivel 9 en adelante ya no dicta.
- **Javi** aparece por primera vez (nivel 20), con la furgoneta en doble fila.
- **Doña Carmen** se nombra en una factura escaneada (nivel 19).
- **Tere** llama por teléfono en la última escena: es el gancho de la Temporada 3.

### Arturo
Es la temporada en la que el jugador comprueba, tocando las máquinas, que lo que Arturo dice no se sostiene. Cuatro afirmaciones, cuatro niveles:

| Dice | Nivel | Lo que encuentra el jugador |
|---|---|---|
| «Ese lector no tiene nada abierto» | 16 | Un acceso de diagnóstico sin contraseña en un puerto alto |
| «La impresora hay que cambiarla» | 17 | El fabricante dice que basta actualizarla |
| «Viene lista de fábrica» | 20 | La contraseña de fábrica abre el panel |
| «El ContaPasos no se conecta a nada» | 22 | Su albarán, con la cláusula del envío de datos |

Y una cosa útil: presta una impresora de sustitución (cierre del Acto III). Mara se lo agradece.

### Dani
Solo rastros: su nombre en el cartel del lector (16) y una nota suya, en primera persona, en la carpeta del escáner (19 y 21). Los personajes le llaman «el chico que venía con Arturo».

## Curiosidades ocultas

Seis hallazgos opcionales con código `CT-xxxx-xxxx`. No bloquean nada.

| Nivel | Qué es | Cómo se encuentra |
|---|---|---|
| 6 | La lista de pendientes de Nico | `ls -a` en la carpeta `publico` |
| 8 | Mensaje en una botella | Un comentario en `tienda.conf`: base64 dos veces |
| 9 | La radio de Sam | La ruta de la lista que lee un proceso |
| 14 | Error 418 | Pedir la página de la cafetera |
| 20 | Lo que la impresora prefiere que no mires | `robots.txt` del panel |
| 21 | El historial de Sam | `.bash_history` en su carpeta |

## Qué deja para después

- El mapa de la red y las contraseñas cambiadas **siguen existiendo** en temporadas posteriores.
- El lector que envía 400 errores por minuto vuelve en la Temporada 6 como ruido que hay que saber reconocer.
- La nota de Dani en la carpeta del escáner es la primera prueba contra lo que contará después.

---

## Acto I · La trastienda

### 01 · Primera vez en la trastienda

- **Lo pide:** Nico
- **Qué pasa:** Bienvenido al otro lado de la tienda. Te he creado una cuenta en una copia del servidor para que practiques sin miedo: aquí no puedes romper nada.
- **Qué tiene que resolver el jugador:** Localiza la nota de Nico y contrasta para qué te ha abierto esta cuenta.
- **Idea nueva:** La terminal: hablar con el ordenador por escrito. Es como entrar a oscuras en un almacén con una linterna: primero preguntas dónde estás, luego alumbras los estantes y, al final, abres la caja que te interesa.
- **Cómo se resuelve:** `pwd` para ver dónde está, `ls` para ver qué hay y `cat bienvenida.txt`. Se indica la ruta de la nota y que la cuenta sirve para explorar.
- **Lo que se demuestra:** Has usado las tres órdenes con las que empieza cualquier sesión de terminal: saber dónde estás, ver qué hay y leer un archivo.
- **Cómo acaba:** Nico: «Ya puedes mirar sin que yo te lleve de la mano. Bueno, casi: Sam anda buscando una lista.»

**Comprobación construida:** campos de datos concretos contrastados con una fuente observada; las notas nunca se evalúan. El texto puede obtenerse con distintas herramientas. Pegar una clave sin este contraste no cierra.

### 02 · La lista que Sam no encuentra

- **Lo pide:** Sam
- **Qué pasa:** Necesito la lista de precios de fruta de este otoño para hacer el pedido al proveedor. Sé que la guardé en la carpeta de documentos, dentro de alguna carpeta de proveedores, pero no recuerdo en cuál.
- **Qué tiene que resolver el jugador:** Encuentra la lista de otoño y contrasta su ruta y el precio de la pera que necesita Sam.
- **Idea nueva:** Carpetas dentro de carpetas. Es un archivador: armario, cajón, carpeta, hoja. cd abre un cajón y ls mira lo que hay dentro.
- **Cómo se resuelve:** Entrar con `cd` por `documentos/proveedores/fruta` y abrir `precios-otono.txt`. Hay una lista de verano parecida que no vale.
- **Lo que se demuestra:** Has recorrido un árbol de carpetas y has distinguido el archivo bueno de otro parecido.
- **Cómo acaba:** Sam: «La de otoño, sí. Ya puedo pedir la pera sin pagar el precio del verano.»

**Comprobación construida:** campos de datos concretos contrastados con una fuente observada; las notas nunca se evalúan. El texto puede obtenerse con distintas herramientas. Pegar una clave sin este contraste no cierra.

### 03 · Archivos que no se ven

- **Lo pide:** Vera
- **Qué pasa:** El turno de noche me deja siempre una nota en la carpeta soporte con el material que falta. Hoy entro y la carpeta parece tener solo lo de siempre.
- **Qué tiene que resolver el jugador:** Localiza el parte oculto y contrasta qué material falta para el turno.
- **Idea nueva:** Archivos ocultos. Es guardar algo detrás de los libros de la estantería.
- **Cómo se resuelve:** `ls soporte` enseña dos archivos; `ls -a soporte` descubre `.nota-noche`. Se abre con `cat`.
- **Lo que se demuestra:** Ocultar no es proteger.
- **Cómo acaba:** Vera deja apuntado el material que falta encima del teclado de Sam. «El siguiente parte lo ponemos donde se vea». La nota oculta no estaba protegida: solo era difícil de encontrar.

**Comprobación construida:** campos de datos concretos contrastados con una fuente observada; las notas nunca se evalúan. El texto puede obtenerse con distintas herramientas. Pegar una clave sin este contraste no cierra.

### 04 · Una aguja en el registro

- **Lo pide:** Vera
- **Qué pasa:** Marta dice que le hemos cobrado dos veces el pedido 311. Para devolverle el dinero necesito contar los cobros que constan en el registro del pedido.
- **Qué tiene que resolver el jugador:** Reúne los movimientos del pedido de Marta y contrasta cuántos cobros tiene.
- **Idea nueva:** Buscar dentro de un archivo. Es el buscador de un documento, el Ctrl+F de toda la vida, pero escrito como orden.
- **Cómo se resuelve:** `head` para ver la forma de las líneas y `grep pedido=311` sobre el registro. Se cuentan solo los movimientos cobrados del pedido; hay entre dos y cuatro cobros según la partida.
- **Cambia en cada partida:** El registro se genera por partida.
- **Lo que se demuestra:** Has separado los movimientos de un pedido entre cientos de líneas y contado sus cobros; creado y enviado no son cobros.
- **Cómo acaba:** Vera cuadra la devolución y enviará el justificante a Marta. Mara necesita una copia para Hacienda.

**Comprobación construida:** campos de datos concretos contrastados con una fuente observada; las notas nunca se evalúan. El texto puede obtenerse con distintas herramientas. Pegar una clave sin este contraste no cierra.

### 05 · ¿Dónde está la copia?

- **Lo pide:** Mara
- **Qué pasa:** Hacienda me pide el catálogo tal como estaba en septiembre. Sé que hacemos copias de seguridad y que se guardan en algún sitio de /srv/tienda, pero ahí dentro hay decenas de carpetas.
- **Qué tiene que resolver el jugador:** Encuentra la copia del catálogo de septiembre y comprueba cuántos productos contiene.
- **Idea nueva:** Buscar archivos por su nombre. Es preguntar en recepción «¿dónde está el expediente que se llama así?» en lugar de abrir todos los cajones del edificio.
- **Cómo se resuelve:** `find /srv/tienda -name "catalogo-septiembre*"` y lectura de todas sus filas para contar productos. Hay copias de otros meses y de otras cosas.
- **Lo que se demuestra:** Has encontrado un archivo concreto entre decenas sin conocer su carpeta, y has usado el comodín para buscar por una parte del nombre.
- **Cómo acaba:** Mara: Justo lo que me pedían. Lara quiere enseñarte algo que le preocupa de la carpeta privada.

**Comprobación construida:** campos de datos concretos contrastados con una fuente observada; las notas nunca se evalúan. El texto puede obtenerse con distintas herramientas. Pegar una clave sin este contraste no cierra.

### 06 · Quién puede leer qué

- **Lo pide:** Lara
- **Qué pasa:** En /srv/tienda/privado se guardan cosas de gerencia. Tu cuenta es de aprendiz, así que no deberías poder leer nada de ahí.
- **Qué tiene que resolver el jugador:** Identifica un archivo sensible legible desde tu cuenta y contrasta sus permisos.
- **Idea nueva:** Permisos: dueño, grupo y los demás. Son las llaves de una oficina: el dueño del despacho tiene la suya, su equipo quizá otra, y luego está lo que queda abierto para cualquiera que pase por el pasillo.
- **Cómo se resuelve:** `whoami`, `id` y `ls -l` sobre la carpeta privada. Un archivo es de su grupo (legítimo), tres son de gerencia y uno de ellos tiene lectura para «los demás»: ese es el fallo.
- **Lo que se demuestra:** Has leído permisos antes de actuar.
- **Cómo acaba:** Lara: Buen hallazgo, y bien hecho lo de mirar antes de abrir. Se lo paso a Nico para que lo corrija. Vera tiene otro registro raro.

**Comprobación construida:** campos de datos concretos contrastados con una fuente observada; las notas nunca se evalúan. El texto puede obtenerse con distintas herramientas. Pegar una clave sin este contraste no cierra.

### 07 · Contar para entender

- **Lo pide:** Vera
- **Qué pasa:** Esta noche ha habido muchísimos intentos fallidos de iniciar sesión. Puede ser un equipo con la contraseña caducada o alguien probando claves, y no lo sabré hasta ver de dónde vienen.
- **Qué tiene que resolver el jugador:** Compara los intentos fallidos y contrasta qué origen acumula más y cuántos tiene.
- **Idea nueva:** Encadenar órdenes con la barra vertical. Es una cadena de cocina: uno pela, otro corta, otro emplata.
- **Cómo se resuelve:** `cut -d " " -f 5 … | sort | uniq -c | sort -n` para contar fallos por origen, y `cat` de la ficha del origen que más tiene. Se contrasta el origen y su número de fallos; la ficha explica a qué equipo corresponde.
- **Cambia en cada partida:** El origen ruidoso cambia.
- **Lo que se demuestra:** Has convertido un registro ilegible en una tabla de pocas líneas y has tomado una decisión con datos.
- **Cómo acaba:** Vera: Era el lector del almacén. Menos mal. Nico tiene una duda sobre algo que ha encontrado en la configuración.

**Comprobación construida:** campos de datos concretos contrastados con una fuente observada; las notas nunca se evalúan. El texto puede obtenerse con distintas herramientas. Pegar una clave sin este contraste no cierra.

### 08 · No es un cifrado

- **Lo pide:** Nico
- **Qué pasa:** Revisando la configuración de Mercurio, la integración de reparto, he visto que quien la montó dejó escrito que el token está «cifrado para que no se vea a simple vista». Tiene letras y números sin sentido y termina en un signo igual.
- **Qué tiene que resolver el jugador:** Saca el token del archivo de configuración, decodifícalo y copia la clave que aparece.
- **Idea nueva:** Codificar no es cifrar. Codificar es escribir una nota en morse: parece raro, pero cualquiera con la tabla la lee.
- **Cómo se resuelve:** `grep token=` sobre la configuración, `cut -d = -f 2-` y `base64 -d`. El token «cifrado» se lee sin ninguna clave.
- **Lo que se demuestra:** Has recuperado un «secreto» sin necesitar ninguna clave.
- **Cómo acaba:** Nico: Lo sabía. Cambio ese token hoy mismo. Has terminado el primer acto: ya sabes moverte por una máquina, buscar, contar y leer permisos. Mañana seguimos; Sam dice que el ordenador del almacén lleva unos días raro.

**Cierre del acto · Acto I completado · La trastienda**

> Mara ha pasado por el obrador con su servilleta tachada en la mano: el pedido de Sam, la devolución de Marta, la copia para Hacienda, los permisos de gerencia y el token de Mercurio.  
> Mara: Cinco problemas de un día corriente y ni uno ha necesitado llamar a nadie de fuera.  
> Nico: Y eso que todo estaba ya ahí dentro; solo faltaba saber preguntar por escrito.  
> Lara: Mañana cambiamos de pregunta: ya no qué hay guardado, sino qué está encendido.  
> Sam: Pues empezad por el ordenador del almacén, que esta tarde ya iba renqueando.  

*Lo aprendido:* Moverte por carpetas y leer archivos; Encontrar archivos ocultos y archivos por su nombre; Filtrar y contar líneas de un registro; Leer permisos y reconocer un archivo mal protegido; Distinguir una codificación de un cifrado.

*Lo siguiente:* El siguiente acto se queda en una máquina, pero cambia la pregunta: ya no qué hay guardado, sino qué está en marcha. Empieza mañana a las siete y media, con Sam mirando un ordenador que no responde.


## Acto II · Lo que está encendido

A la mañana siguiente, a las siete y media, el ordenador del almacén casi no responde. Nico te abre una cuenta en una copia de ese equipo. Ya no se trata de qué hay guardado, sino de qué está en marcha.

### 09 · El ordenador que va a pedales

- **Lo pide:** Sam
- **Qué pasa:** Son las siete y media y el ordenador del almacén tarda un minuto en abrir una carpeta. Tengo catorce cajas de Mercurio por etiquetar antes de las nueve y Javi, el repartidor, no espera.
- **Qué tiene que resolver el jugador:** Compara las tareas en marcha y contrasta el PID y la ruta del archivo de estado de la que gasta casi todo el procesador.
- **Idea nueva:** Procesos: los programas que están en marcha. Las recetas guardadas en el cajón no gastan gas.
- **Cómo se resuelve:** `ps aux`, buscar el proceso con más procesador y leer el `estado.txt` de su carpeta. Hay cuatro tareas: se comparan su CPU, su PID y su estado; solo una está atascada.
- **Cambia en cada partida:** Qué tarea se atasca.
- **Lo que se demuestra:** Has encontrado el proceso que acaparaba el procesador y has leído por qué: un programa que reintentaba sin pausa algo que no podía conseguir.
- **Cómo acaba:** Sam: ¡Era eso! Ya lo he parado y vuelve a ir fino. Las cajas salen a tiempo. Nico dice que, ya que estás dentro, mires otra cosa que le ronda la cabeza.

**Comprobación construida:** campos de datos concretos contrastados con una fuente observada; las notas nunca se evalúan. El texto puede obtenerse con distintas herramientas. Pegar una clave sin este contraste no cierra.

### 10 · Ventanillas que dan a la calle

- **Lo pide:** Nico
- **Qué pasa:** Lo de Sam me ha dejado pensando en qué más tengo encendido en ese equipo sin acordarme. Un programa puede atender peticiones que le llegan por la red; para eso abre un puerto, que es como una ventanilla con número.
- **Qué tiene que resolver el jugador:** Compara los servicios que escuchan con el inventario y prueba el que sobra.
- **Idea nueva:** Puertos: las ventanillas de una máquina. Un edificio tiene una sola dirección postal y muchas ventanillas numeradas. 127.0.0.1 es una ventanilla interior, solo para empleados. 0.0.0.0 es una ventanilla que da a la calle.
- **Cómo se resuelve:** `ss -tlnp`, comparar con `servicios-previstos.txt`, encontrar el puerto que sobra (escucha en 0.0.0.0) y pedir su página con `curl http://127.0.0.1:PUERTO/`.
- **Cambia en cada partida:** El puerto que sobra.
- **Lo que se demuestra:** Has hecho un inventario de puertos y lo has comparado con lo previsto.
- **Cómo acaba:** Nico: Mío, sí. Lo apago ahora mismo. Gracias por no reírte. Vera te busca: dice que la web de soporte «dice cosas raras».

**Comprobación construida:** campos de datos concretos contrastados con una fuente observada; las notas nunca se evalúan. El texto puede obtenerse con distintas herramientas. Pegar una clave sin este contraste no cierra.

### 11 · El cartel de pruebas

- **Lo pide:** Vera
- **Qué pasa:** Desde ayer, a los clientes que entran a soporte les sale arriba un cartel que dice «MODO PRUEBAS · los pedidos no son reales». Ya me han escrito tres por WhatsApp preguntando si su pedido cuenta.
- **Qué tiene que resolver el jugador:** Localiza los ajustes que cargó el programa y contrástalos con el cartel que ve Vera.
- **Idea nueva:** Variables de entorno: los ajustes que un programa lleva puestos. Es la hoja que se le da a un camarero al empezar el turno.
- **Cómo se resuelve:** `env` enseña una variable con la ruta del archivo de ajustes cargado. Es un `.env` oculto: se abre con `cat`. Hay tres `.env`; solo vale el que señala la variable.
- **Cambia en cada partida:** Qué archivo está cargado.
- **Lo que se demuestra:** Has leído los ajustes con los que arrancó el programa y has encontrado el archivo que mandaba.
- **Cómo acaba:** Vera: Cartel fuera. Ya contesto a los tres clientes. Mara tiene cara de pocos amigos: algo de un correo que le llega de madrugada.

**Comprobación construida:** campos de datos concretos contrastados con una fuente observada; las notas nunca se evalúan. El texto puede obtenerse con distintas herramientas. Pegar una clave sin este contraste no cierra.

### 12 · Las tres y diez de la madrugada

- **Lo pide:** Mara
- **Qué pasa:** Llevo cuatro noches recibiendo a las tres y diez un correo que dice «copia fallida». A esa hora aquí no hay nadie.
- **Qué tiene que resolver el jugador:** Sigue la tarea de las 03:10 hasta su programa y su registro para explicar el fallo.
- **Idea nueva:** Tareas programadas. Es el riego automático de un jardín: funciona sin que nadie esté.
- **Cómo se resuelve:** `crontab -l` no da nada; las tareas están en `/etc/cron.d/tienda`. Buscar la línea de las 03:10, abrir el programa que lanza, ver en qué registro escribe y leerlo.
- **Cambia en cada partida:** Qué programa corre a las 03:10.
- **Lo que se demuestra:** Has leído una tabla de tareas programadas, has seguido el hilo hasta el programa y de ahí hasta su registro.
- **Cómo acaba:** Sam: Vale, fui yo. Desenchufé el disco para cargar el móvil y se me pasó volver a ponerlo. Ya está enchufado, y Mara le ha puesto una pegatina: «NO TOCAR (va por ti, Sam)».

**Cierre del acto · Acto II completado · Lo que está encendido**

> Mara: Entonces, ¿nos han atacado o no?  
> Lara: No. Un programa atascado, un servidor de pruebas olvidado, un ajuste cambiado y un disco desenchufado. Cuatro despistes.  
> Mara: Casi prefería un ataque. Eso se le puede echar en cara a alguien de fuera.  
> Nico: Me doy por aludido.  
> Sam: Y yo.  

*Lo aprendido:* Ver qué programas están en marcha y cuál gasta más; Saber qué puertos escuchan y si dan a la red o solo a la máquina; Leer los ajustes con los que arranca un programa; Seguir una tarea programada hasta su registro.

*Lo siguiente:* Hasta aquí has mirado una sola máquina por dentro. En la tienda hay más: el router, la impresora de etiquetas, el servidor de fotos. Esta mañana ha habido un corte de luz y Sam dice que «la impresora ha desaparecido».


**Comprobación construida:** campos de datos concretos contrastados con una fuente observada; las notas nunca se evalúan. El texto puede obtenerse con distintas herramientas. Pegar una clave sin este contraste no cierra.

## Acto III · El mapa de la red

Un corte de luz ha reiniciado el router y nada está donde estaba. Nico ha montado una maqueta de la red de la tienda con los mismos aparatos. Sus direcciones cambian en cada partida y todo lo que explores aquí es de práctica.

### 13 · ¿Dónde estoy?

- **Lo pide:** Lara
- **Qué pasa:** Ha habido un corte de luz y el router se ha reiniciado. Sam dice que la impresora «ha desaparecido» y Vera que su enlace a las fotos no abre.
- **Qué tiene que resolver el jugador:** Averigua tu dirección y tu puerta de enlace; comprueba que el router responde.
- **Idea nueva:** Direcciones IP y puerta de enlace. Es una calle: «Calle 10.10.1» es la misma para todos los vecinos y el último número es el portal.
- **Cómo se resuelve:** `ip a` para su dirección, `ip route` para la puerta de enlace, `ping` para comprobar que responde y `curl` a esa dirección para leer la página del router.
- **Cambia en cada partida:** La puerta de enlace puede ser la .1 o la .254.
- **Lo que se demuestra:** Has preguntado a tu máquina su dirección y su puerta de enlace en lugar de darlas por sabidas, y has comprobado que el router responde.
- **Cómo acaba:** Lara: Bien. Ya sabes dónde estás. Ahora toca saber quién más hay en la calle. Sam tiene algo que confesar sobre una radio.

**Comprobación construida:** campos de datos concretos contrastados con una fuente observada; las notas nunca se evalúan. El texto puede obtenerse con distintas herramientas. Pegar una clave sin este contraste no cierra.

### 14 · Pasar lista

- **Lo pide:** Sam
- **Qué pasa:** A ver, que yo solo quería oír la radio en el almacén. Como el wifi no llegaba, traje de casa un repetidor y lo enchufé detrás de las cajas.
- **Qué tiene que resolver el jugador:** Compara los equipos que responden con el inventario y averigua qué ofrece el que falta.
- **Idea nueva:** Descubrir qué hay en una red. Es pasar lista en clase: dices todos los nombres y apuntas quién contesta.
- **Cómo se resuelve:** `nmap -sn 10.10.1.0/24`, tachar con `inventario-red.txt` y pedir con `curl` la página de la dirección que sobra. Se contrasta qué dirección no está en el inventario y qué equipo anuncia su página.
- **Cambia en cada partida:** Todas las direcciones.
- **Lo que se demuestra:** Has barrido la red, has comparado lo que responde con lo que estaba apuntado y has encontrado un aparato no autorizado: un repetidor doméstico que además abría una red wifi sin contraseña.
- **Cómo acaba:** Sam: Era el mío. Lo desenchufo. Pero que conste que la radio ayuda a etiquetar. Nico: Te pongo un altavoz con cable. Vera sigue sin poder abrir las fotos.

**Comprobación construida:** campos de datos concretos contrastados con una fuente observada; las notas nunca se evalúan. El texto puede obtenerse con distintas herramientas. Pegar una clave sin este contraste no cierra.

### 15 · El enlace que ya no lleva a ningún sitio

- **Lo pide:** Vera
- **Qué pasa:** Cuando un cliente pregunta por un zumo le mando la foto, y la saco de http://fotos.tienda.lan. Desde el corte de luz ese enlace no abre desde esta máquina.
- **Qué tiene que resolver el jugador:** Contrasta la dirección antigua de fotos con la actual y prueba el servidor correcto.
- **Idea nueva:** Nombres y direcciones. Es la agenda del móvil frente a preguntar el número en información.
- **Cómo se resuelve:** `cat /etc/hosts` muestra una dirección antigua para `fotos`; `ping` no responde; `nslookup fotos.tienda.lan` da la buena. `curl` a esa dirección.
- **Cambia en cada partida:** Las direcciones vieja y nueva.
- **Lo que se demuestra:** El servidor estaba bien y el servidor de nombres también.
- **Cómo acaba:** Vera: ¡Ya abre! Nico ha borrado esa línea y le ha dado dirección fija al servidor. Lara quiere que mires con más calma el ordenador del almacén.

**Comprobación construida:** campos de datos concretos contrastados con una fuente observada; las notas nunca se evalúan. El texto puede obtenerse con distintas herramientas. Pegar una clave sin este contraste no cierra.

### 16 · Llamar a todas las puertas

- **Lo pide:** Lara
- **Qué pasa:** Ya sabes qué máquinas hay. Ahora toca saber qué ofrece cada una.
- **Qué tiene que resolver el jugador:** Localiza el diagnóstico que no aparecía en el escaneo habitual y comprueba si pide contraseña.
- **Idea nueva:** Escanear puertos. Es recorrer el pasillo de un hotel llamando a cada puerta.
- **Cómo se resuelve:** `nmap almacen` enseña tres puertos; `nmap -p- almacen` descubre uno alto. `nc almacen PUERTO` muestra el cartel del servicio con el resultado del diagnóstico.
- **Cambia en cada partida:** El puerto alto.
- **Lo que se demuestra:** El escaneo por defecto no enseñaba el servicio que buscabas.
- **Cómo acaba:** Lara: Ahí lo tienes. Y fíjate en lo que cuenta el propio servicio: cuatrocientos errores por minuto por un cable doblado. Guarda ese dato. Algún día alguien tendrá que distinguir ese ruido de un ataque.

**Comprobación construida:** campos de datos concretos contrastados con una fuente observada; las notas nunca se evalúan. El texto puede obtenerse con distintas herramientas. Pegar una clave sin este contraste no cierra.

### 17 · ¿Quién vive detrás de la puerta?

- **Lo pide:** Mara
- **Qué pasa:** He llamado al fabricante de la impresora de etiquetas porque se atasca. Para atenderme en garantía me piden el número de serie.
- **Qué tiene que resolver el jugador:** Averigua en qué puerto está el panel web de la impresora y copia el número de serie que envía en sus cabeceras.
- **Idea nueva:** Servicios que se presentan solos. Es la placa del portal: antes de que nadie abra ya sabes si es una gestoría o un dentista, y a veces hasta el año en que se colegió.
- **Cómo se resuelve:** `nmap -sV etiquetas` para encontrar el puerto del panel y `curl -I` para leer las cabeceras: el número de serie va en una de ellas, no en la página.
- **Cambia en cada partida:** El puerto del panel y el modelo.
- **Lo que se demuestra:** La impresora decía su fabricante, su modelo, la versión de su programa y su número de serie a cualquiera de la red que preguntase.
- **Cómo acaba:** Mara: Número de serie dictado. El fabricante dice que hay una actualización pendiente desde 2023 y que con eso deja de atascarse. O sea, que no había que cambiarla. Lo apunto para cuando vuelva Arturo. Lara: Ya tenemos mapa. Ahora toca lo incómodo: comprobar qué puertas se abren sin llave.

**Cierre del acto · Acto III completado · El mapa de la red**

> Lara ha pegado un folio en la pared del obrador con cinco cajas dibujadas a boli: router, web, almacén, etiquetas, fotos. Al lado de cada una, sus puertos.  
> Mara: ¿Y esto antes no lo teníamos?  
> Nico: Lo tenía yo en la cabeza.  
> Mara: Pues tu cabeza no estaba aquí cuando se fue la luz.  
> Esa tarde llama Arturo. No sabe nada de la actualización, pero se ofrece a traer una impresora de sustitución mientras se instala.  
> Mara: Tráela. Eso sí me sirve, y te lo agradezco.  

*Lo aprendido:* Saber tu dirección y tu puerta de enlace; Descubrir qué máquinas responden y compararlas con el inventario; Entender quién traduce los nombres a direcciones; Escanear todos los puertos, no solo los habituales; Preguntar a un servicio quién es y en qué versión.

*Lo siguiente:* El mapa dice qué puertas existen. El último acto comprueba cuáles se abren sin llave, o con la llave que venía en la caja.


## Acto IV · Puertas abiertas

Ya hay un mapa pegado en la pared del obrador. Lara, con permiso de Mara, quiere comprobar qué puertas de ese mapa se abren sin llave. Todo ocurre en la maqueta de práctica de la red.

### 18 · El buzón sin llave

- **Lo pide:** Sam
- **Qué pasa:** El fotógrafo que nos hace las fotos de las botellas las sube él mismo al servidor de fotos por algo que se llama FTP. Para no tener que darle un usuario, Nico lo dejó de forma que entra cualquiera: se pone «anonymous» de nombre y ya.
- **Qué tiene que resolver el jugador:** Accede al buzón FTP, distingue el archivo que no es una foto y comprueba qué datos deja leer.
- **Idea nueva:** Acceso anónimo. Es la mesa de la entrada donde se dejan los folletos.
- **Cómo se resuelve:** `ftp fotos`, usuario `anonymous`, contraseña vacía; `ls`, `get` del archivo que no es una foto, `bye` y `cat`.
- **Cambia en cada partida:** El nombre del archivo.
- **Lo que se demuestra:** Has entrado sin contraseña en un servicio de archivos y has encontrado, entre fotos de botellas, una hoja con nombres, calles y teléfonos de clientes.
- **Cómo acaba:** Sam: Ahí seguía. Borrada. No vuelvo a usar eso como si fuera un pendrive. Mara: ¿Y lo que escaneamos? Porque el escáner también guarda las cosas «en una carpeta de la red»…

**Comprobación construida:** acceso o lectura efectiva en el modelo de la partida, sin entregar código.

### 19 · La carpeta del escáner

- **Lo pide:** Mara
- **Qué pasa:** El escáner de la tienda guarda lo que se escanea en una carpeta compartida del ordenador del almacén. Ayer escaneé una factura de la gestoría de doña Carmen, con mis datos fiscales.
- **Qué tiene que resolver el jugador:** Compara las carpetas compartidas, localiza la que permite invitados y comprueba la factura autorizada.
- **Idea nueva:** Carpetas compartidas en red. Son los armarios de una oficina: unos con llave y otros no.
- **Cómo se resuelve:** `smbclient -L //almacen -N` lista las carpetas; probar cada una con `-N`: una deja entrar. Dentro, `ls`, `get` de la factura, `exit` y `cat`.
- **Cambia en cada partida:** Qué carpeta deja entrar.
- **Lo que se demuestra:** De todas las carpetas compartidas, una aceptaba invitados, y era justo donde un aparato dejaba documentos sensibles.
- **Cómo acaba:** Mara: Pues muy fácil lo dejó Dani, sí. Y lo dejó escrito en la propia carpeta, que es lo que más me llama la atención. Nico la está cerrando. Y hablando de aparatos: Javi lleva diez minutos en doble fila porque las etiquetas de Mercurio no salen.

**Comprobación construida:** acceso o lectura efectiva en el modelo de la partida, sin entregar código.

### 20 · La contraseña que venía en la caja

- **Lo pide:** Javi
- **Qué pasa:** Soy Javi, el de Mercurio. Tengo la furgoneta en doble fila y catorce cajas vuestras sin etiqueta.
- **Qué tiene que resolver el jugador:** Contrasta el manual con el modelo del equipo y demuestra si la clave de fábrica abre la administración.
- **Idea nueva:** Contraseñas de fábrica. Es la maleta nueva con el candado en 0-0-0.
- **Cómo se resuelve:** Leer la guía en `manuales/`; `curl -I http://etiquetas/` para ver el modelo en la cabecera `Server`; `curl -u admin:MODELO http://etiquetas/admin`.
- **Cambia en cada partida:** El modelo, y con él la contraseña.
- **Lo que se demuestra:** No has adivinado nada: has leído un manual público y una cabecera que el aparato enseña a cualquiera.
- **Cómo acaba:** Javi: ¡Ya salen! Catorce etiquetas. Os debo una. Y cambiad eso, que hasta yo lo he entendido. Nico: La cambio ahora. «Lista de fábrica», decía Arturito. Javi: No le llames así delante de él, que se pone malo. Lara se ha quedado pensando en un archivo que vio en la carpeta del escáner.

**Comprobación construida:** acceso o lectura efectiva en el modelo de la partida, sin entregar código.

### 21 · La de siempre

- **Lo pide:** Lara
- **Qué pasa:** En la carpeta del escáner, además de documentos, hay un archivo de configuración. Sam lo creó para que el escáner subiera fotos sin preguntarle la contraseña cada vez.
- **Qué tiene que resolver el jugador:** Comprueba si la credencial del escáner también permite entrar como Sam en el almacén y leer su aviso.
- **Idea nueva:** Reutilizar contraseñas. Es llevar la misma llave para el trastero, el portal y la caja del negocio.
- **Cómo se resuelve:** Entrar en la carpeta `escaner`, descargar `subir-fotos.conf` y leer usuario y clave; `ssh sam@almacen` con esa clave; dentro, leer `avisos/para-mara.txt`; `exit`.
- **Cambia en cada partida:** La contraseña de Sam.
- **Lo que se demuestra:** Has encadenado dos cosas pequeñas: una carpeta abierta a invitados y una contraseña repetida.
- **Cómo acaba:** Sam: O sea, que mi contraseña buena estaba escrita en la carpeta del escáner. Vale. Hoy las cambio todas, y cada una distinta. ¿Eso del gestor me lo enseñas, Lara? Mara: Queda una cosa. Un aparato que yo no he comprado.

**Comprobación construida:** acceso o lectura efectiva en el modelo de la partida, sin entregar código.

### 22 · El aparato que nadie compró

- **Lo pide:** Mara
- **Qué pasa:** El mes pasado vino Arturo, el de ServiBarrio Digital, el mismo que nos lleva el mantenimiento de la impresora y del lector. Dejó «en depósito, sin compromiso» un aparato encima de la puerta que cuenta la gente que entra.
- **Qué tiene que resolver el jugador:** Localiza el aparato fuera del inventario, consigue un acceso autorizado de práctica y averigua qué está enviando.
- **Idea nueva:** Método: del mapa al acceso. Es revisar una casa antes de comprarla: primero el plano, luego cada habitación, luego los enchufes.
- **Cómo se resuelve:** Barrido para encontrar la dirección sin nombre; `nmap -p- -sV` para ver su panel en un puerto alto y su modelo; manual y albarán en el FTP anónimo de fotos; `curl -u tecnico:MODELO …/tecnico`; `ssh` con la cuenta que enseña esa página; `ls -a` y leer el registro oculto de envíos.
- **Cambia en cada partida:** Direcciones, puerto, modelo y contraseña.
- **Lo que se demuestra:** Has hecho una revisión completa sin guion: descubrimiento, puertos, versiones, un manual público, una contraseña de fábrica, un acceso remoto y, dentro, la prueba de que el aparato tenía activado un envío diario de datos de la tienda a su fabricante sin que nadie lo hubiera aceptado.
- **Cómo acaba:** Mara: «No se conecta a nada», decía. Contaba clientes, móviles y hasta el nombre de nuestra wifi, y lo tenía preparado para mandarlo fuera. Lo desenchufo yo misma, y el lunes hablo con Arturo de su contrato con esto delante. Lara: Guarda tu cuaderno de campo. Lo que has apuntado estas dos semanas es tuyo y sirve fuera de esta tienda.

**Cierre del acto · Temporada 2 completada · Fuera del navegador**

> Viernes, ocho de la tarde. Sam reparte vasos de zumo de pera en el obrador.  
> Mara: Dos semanas y ni un ataque. Y aun así: un buzón abierto, una carpeta sin llave, una impresora con la clave de la caja, una contraseña para todo y un chivato encima de la puerta.  
> Lara: Es lo normal. Casi nada de lo que se rompe lo rompe un genio. Lo abre un despiste.  
> Nico: He cerrado el buzón, he puesto claves nuevas y el mapa de la red está en la pared.  
> Arturo: Ese envío de datos lo dejaría activado Dani, que ya no trabaja conmigo.  
> Lara: El albarán de depósito lleva tu sello, y la cláusula del envío está en tu letra pequeña. Lo que hiciera Dani, se lo preguntaremos a Dani.  
> Mara: Y la impresora de sustitución, gracias. Las dos cosas son verdad.  
> Vera: Por cierto, ha llamado Tere, la del bar El Rincón. Quiere quince cajas a la semana y pregunta si puede hacer el pedido por la web.  

*Lo aprendido:* Probar accesos anónimos y de invitado en servicios de archivos; Reconocer y comprobar contraseñas de fábrica; Ver cómo una contraseña repetida abre otra máquina; Hacer una revisión completa sin guion y documentarla.

*Lo siguiente:* La próxima temporada vuelve a la web con todo lo que ahora sabes: un portal de pedidos para bares, cupones y lo que ocurre cuando una aplicación se fía demasiado de lo que le escriben. Está disponible desde el menú de temporadas.

**Comprobación construida:** acceso o lectura efectiva en el modelo de la partida, sin entregar código.

## Archivos

- Contenido: `content/es/season-2/act-1.json` … `act-4.json` y `curiosities.json`.
- Motor: `services/terminal/shell.ts`, `network.ts` y `worlds.ts`.
- API: `services/classroom-api/season-two.ts`.
- Pruebas: `tests/scenario-validation/season-two.test.ts` y `season-two-network.test.ts`.

**Reanudación y comprobaciones construidas:** GET conserva la sesión; recarga y reinicio conservan carpeta, máquinas, preguntas, conexiones y descargas del modelo. La copia histórica conserva logros y notas, con escenario nuevo. El precio mayorista, el material pendiente, los cobros y el tamaño de la copia de catálogo también varían por partida. El nivel 7 exige consultar tanto el registro como la ficha del origen ganador en `origenes/`; el nivel 17 mueve siempre el panel de la impresora fuera del puerto 80; la terminal admite `less`/`more`, completado con `Tab` tras espacio y avisos de principiante ante `http://`, carpetas o mayúsculas; el contraste admite formatos humanos equivalentes (`~/`, `€/kg`, guion de `ls -l`, `/24` o botones de elección cerrada) y rechaza respuestas sin fuente con un recordatorio específico del paso pendiente. Los cierres de acto y las escenas con varias voces muestran retratos ilustrados y el barrio ilustrado refleja el avance de T2 en Sam, Nico y la impresora de etiquetas.
