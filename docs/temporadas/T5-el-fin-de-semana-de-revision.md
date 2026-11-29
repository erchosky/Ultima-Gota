# Temporada 5 · El fin de semana de revisión

> **HECHA. 16 niveles jugables.** Esta ficha describe el motor de `services/revision/`, la pantalla `/revision` y sus comprobaciones. Contiene soluciones de autor; no se sirve al jugador.

**16 niveles en cuatro actos. Un sábado y un domingo de la semana 7 de la historia.**

## De qué va

Al final de la Temporada 4 apareció un cable que nadie había dibujado: el ordenador del obrador está conectado a una segunda red, la del despacho de **doña Carmen**, la gestora. Ella lleva años recibiendo las facturas de la tienda por esa vía, y ahora quiere conectarlo «bien» para que la contabilidad se actualice sola.

Mara toma una decisión que no había tomado nunca: **cerrar un fin de semana entero** para revisarlo todo antes de conectar nada. Sin clientes, sin repartos, con la persiana bajada y bocadillos en el obrador.

Tiene dos mitades:

- **Sábado:** llegar a la otra red y ver qué hay. Es la primera vez que el aprendiz trabaja sin que nadie le diga por dónde seguir.
- **Domingo:** con todo el sistema delante, volver al principio. Los registros del **Día 0**, la queja de Alba con la que empezó la saga, por fin se pueden leer completos. Se descubre que lo que parecía una sola historia eran tres.

**Es el cierre del lado ofensivo:** moverse entre redes, encadenar hallazgos y hacer una evaluación completa sin guion. Y es la temporada donde el aprendiz aprende **cuándo parar**.

## Qué sabe el jugador al entrar y al salir

- **Al entrar:** todo lo anterior. En especial, la terminal y la red de la Temporada 2 y los accesos y la subida de privilegios de la Temporada 4.
- **Al salir:** leer interfaces y rutas de una máquina con dos redes, usar un equipo intermedio para alcanzar otra red, montar un túnel y entender por dónde pasa, enumerar una red a través de otra máquina, decidir qué investigar sin lista, demostrar un acceso con el mínimo daño, contrastar registros de fuentes y relojes distintos, y redactar conclusiones separando lo probado de lo supuesto.

## Cómo se juega

La **terminal**, sobre una red con dos subredes:

- Una subred privada de la tienda: trastienda, web, fotos y obrador.
- Otra subred privada del despacho: ordenador de Carmen, facturas, disco de copias y multifunción.
- Las direcciones, credenciales, puerto alto y factura de prueba se generan por partida; las dos subredes se consultan en las interfaces y rutas del obrador.
- El **ordenador del obrador** tiene una pata en cada una.

En el Acto IV se añade una herramienta nueva, el **tablero de evidencias**: una mesa donde el jugador coloca registros recuperados, los ordena y los une o separa. Es la primera pieza de lo que en la Temporada 6 será el visor de turno.

**Cómo se comprueba.** Por efecto, como en la Temporada 4. En el Acto IV, por **relaciones**: el jugador une cada hecho con el registro que lo sostiene y marca qué queda sin demostrar. No se evalúa texto libre.

**Hay un tiempo narrativo, no un reloj.** Es sábado por la mañana, luego sábado por la tarde, luego domingo. Nada caduca si el jugador tarda.

## Motor implementado

- **Dos subredes y alcance real:** desde una máquina solo se llega a lo que su red permite. Conocer una dirección no basta.
- **Túneles:** `ssh -L` abre un puerto local que lleva, a través del equipo intermedio, a un servicio de la otra red. El túnel se puede listar y cerrar.
- **Órdenes ejecutadas desde otra máquina:** al entrar por `ssh` en el obrador, `nmap` y `curl` ven lo que ve el obrador.
- **Registros históricos con procedencia:** archivos del Día 0 guardados en distintas máquinas, con su fuente, su reloj y su formato. **Nunca se generan a partir de lo que hace el jugador.**
- **Tablero de evidencias:** unir, separar y ordenar registros; marcar límites.

## Curva de dificultad

| Acto | Pregunta | Dificultad |
|---|---|---|
| I · Dos redes | ¿Cómo se llega a un sitio al que no se llega? | Media-alta: tres conceptos de red nuevos, uno por nivel |
| II · El despacho de doña Carmen | ¿Qué hay al otro lado? | Alta: lo de siempre, pero a través de otra máquina |
| III · Sin guion | ¿Por dónde sigo y cuándo paro? | Muy alta: el jugador decide; es el examen del lado rojo |
| IV · El Día 0 | ¿Qué pasó de verdad y qué podemos afirmar? | Alta por razonamiento, no por técnica |

## Progresión misión a misión

Escalones y estilos explicados en [TEMPORADAS.md](../TEMPORADAS.md) y [DISENO-DE-EJERCICIOS.md](../DISENO-DE-EJERCICIOS.md).

| # | Misión | Escalón | Estilo | Lo que se aprende, con su nombre |
|---|---|---|---|---|
| 01 | El cable de la gestoría | 3 | Sala guiada | Interfaces y rutas: una máquina en dos redes |
| 02 | Saber la dirección no es llegar | 3 | Sala guiada | Alcance entre redes |
| 03 | El equipo que está en las dos | 4 | Nivel de wargame | Salto a través de una máquina intermedia (pivoting) |
| 04 | Un túnel con nombre y apellidos | 4 | Sala guiada | Reenvío de puertos por SSH |
| 05 | Pasar lista en la otra calle | 4 | Nivel de wargame | Descubrimiento y enumeración a través del salto |
| 06 | El programa de facturas | 5 | Máquina sin guion | Reconocer un fallo ya conocido sin que nadie diga cuál |
| 07 | La hoja de las claves | 4 | Hallazgo de tienda | Credenciales en recursos compartidos |
| 08 | La copia que viaja sola | 4 | Nivel de wargame | Movimiento lateral con credenciales de una tarea |
| 09 | Por dónde seguir | 6 | Máquina sin guion | Priorizar y descartar indicios |
| 10 | Cuatro máquinas, ningún mapa | 6 | Máquina sin guion | Evaluación completa de varias máquinas y dos redes |
| 11 | Lo mínimo que hace falta demostrar | 6 | Decisión | Alcance y ética: demostrar con el mínimo daño |
| 12 | Las piezas históricas | 3 | Investigación | Procedencia de un registro |
| 13 | Relojes que no dicen la misma hora | 3 | Investigación | Zonas horarias en registros |
| 14 | Tres historias que parecían una | 4 | Investigación | Correlación: unir solo lo que comparte una prueba |
| 15 | Lo que dijo Arturo | 4 | Investigación | Contrastar afirmaciones con documentos |
| 16 | Lo que podemos afirmar | 5 | Investigación | Conclusiones: probado, probable y desconocido |

## Los personajes en esta temporada

- **Doña Carmen** aparece por fin en persona. Sesenta años, treinta de gestora, una hoja de cálculo que nadie más entiende y una memoria perfecta para fechas y facturas. No sabe de redes y **detecta dos incoherencias que a los técnicos se les escapan**, porque sabe cuándo se emitió cada factura. Trata de usted a todo el mundo menos a Mara.
- **Mara** decide cerrar el fin de semana. Es la primera vez que antepone revisar a vender. El domingo por la noche decide si abre el lunes.
- **Lara** casi no ayuda en el Acto III, y lo dice: «Hoy miro yo. Tú decides.» En el Acto IV vuelve, porque separar hechos es lo que más le importa enseñar.
- **Nico** trae el mapa de la pared y lo amplía con rotulador. Por primera vez es él quien pide que alguien revise lo suyo antes de darlo por bueno.
- **Sam** se encarga de los bocadillos y de recordar qué pasó cada día: «Ese martes no vino Javi, que tenía la ITV.» Su memoria de almacén fecha dos registros.
- **Vera** aporta los mensajes de aquel día: la queja de Alba, con su hora exacta.
- **Alba** vuelve. Pasa el domingo a comprar, ve la persiana a medias y pregunta. Mara le cuenta, sin tecnicismos, qué pasó con su pedido. Es la escena que cierra el círculo de la Temporada 1.
- **Ivo** aparece por primera vez, por teléfono. Explica dos cosas de cuando él montó la campaña antigua. Una se confirma con un registro; la otra no se puede comprobar, y así queda escrita.
- **Javi** aporta su hoja de ruta del Día 0: a qué hora recogió de verdad el pedido 205.

### Arturo
- Se presenta el sábado «a echar una mano», sin que nadie le llame. Sabía que la tienda cerraba. **Otra vez sabe algo que no debería.**
- Lleva meses diciendo que lo del Día 0 fue «cosa de Ivo» y, últimamente, que «Nico dejó aquello abierto». En el nivel 15 el jugador contrasta sus frases, una por una, con contratos, albaranes y fechas. **Cuatro de cinco no se sostienen como afirmaciones completas:** dos falsas, una no demostrada y otra parcial. La afirmación sobre su falta de accesos se reconoce dentro del alcance del contrato y los registros examinados.
- El contrato conserva su fecha de fin; no se recalcula a partir del texto de una escena. Mara lo lee entero por primera vez.
- **Lo que no pasa:** no se demuestra que Arturo hiciera nada el Día 0, porque no lo hizo. Desmentirle no lo convierte en culpable de aquello.

### Dani
- Conoce el despacho de doña Carmen: lo cableó él hace dos años, cuando aún trabajaba con Arturo. Dibuja de memoria por dónde va el cable, y acierta.
- Parte de lo que cuenta sobre aquella instalación es exacta. Otra parte le deja mejor de lo que fue.
- **El rastro del dinero (nivel 15).** Entre los papeles de ServiBarrio que Arturo dejó en el buzón de fotos hay un extracto de «comisiones atrasadas» con pagos pequeños a Dani. Las fechas de tres pagos coinciden con tres veces que Arturo supo algo antes de tiempo.
- **No se resuelve aquí.** El jugador sabe que hay pagos y que hay coincidencias. No sabe qué se dijo. Lara: «Coincidir no es causar. Pero se lo voy a preguntar.» La respuesta de Dani, en la Temporada 6.

## Ejercicios

### Acto I · Dos redes (sábado por la mañana)

#### 01 · El cable de la gestoría
- **Lo pide:** Nico
- **Qué pasa:** Nico ha seguido el cable con la mano hasta una roseta que pone «GEST.» en rotulador. No está en su mapa. Quiere saber, antes de tocar nada, qué ve el ordenador del obrador que no vean los demás.
- **Qué tiene que resolver:** Comprobar que el ordenador del obrador tiene dos conexiones de red y a qué red pertenece cada una.
- **Idea nueva:** Una máquina puede estar en dos redes a la vez. Es una casa que hace esquina: tiene puerta a dos calles, y por dentro se pasa de una a otra.
- **Cómo se resolvería:** Entrar en el obrador con la cuenta de la Temporada 4. `ip a`: aparecen dos interfaces con dos direcciones. `ip route`: dos redes, una puerta de enlace.
- **Cómo se comprueba:** Se han consultado `ip a` e `ip route` desde el obrador. Una dirección suelta o leer los hosts no basta.
- **Cómo acaba:** Nico pinta una segunda calle en el mapa de la pared. Doña Carmen, al teléfono: «Ese cable lo puso un chico muy apañado, hará dos años.» Sam: «Dani.»

#### 02 · Saber la dirección no es llegar
- **Lo pide:** Lara
- **Qué pasa:** Doña Carmen ha dictado la dirección de su ordenador. El aprendiz la prueba desde su máquina de siempre y no responde. Desde el obrador, sí.
- **Qué tiene que resolver:** Demostrar que la misma dirección se alcanza desde una máquina y no desde otra, y explicar por qué con las rutas.
- **Idea nueva:** Alcance. Que exista una dirección no significa que haya camino hasta ella. Es saber el número del portal de una calle cortada.
- **Cómo se resolvería:** `ping` desde la trastienda: inalcanzable. `ip route` en la trastienda: solo conoce su subred de la tienda. Mismo `ping` desde el obrador: responde.
- **Cómo se comprueba:** Las dos pruebas hechas desde las dos máquinas, con resultados distintos.
- **Cómo acaba:** Lara: «Apunta esto, que es media seguridad de redes: no todo el mundo llega a todo. Y hoy vamos a ver quién llega adonde no debería.»

#### 03 · El equipo que está en las dos
- **Lo pide:** Mara
- **Qué pasa:** Mara quiere saber una cosa concreta: si alguien entrara en el ordenador del obrador, como se entró en la Temporada 4, ¿podría seguir hasta el despacho de Carmen?
- **Qué tiene que resolver:** Usar el obrador como punto de paso para ver, desde él, qué máquinas hay encendidas en la red del despacho.
- **Idea nueva:** Salto. Para llegar a una red a la que no llegas, usas una máquina que sí llega. Es pedirle a alguien que está dentro que mire por ti.
- **Cómo se resolvería:** `ssh` al obrador y, desde allí, `nmap -sn RED-DEL-DESPACHO/24`. Aparecen cuatro equipos. El mismo barrido desde la trastienda no devuelve ninguno.
- **Cambia en cada partida:** Las direcciones de los equipos del despacho.
- **Cómo se comprueba:** Se han contrastado los barridos desde trastienda y obrador; el del obrador muestra los cuatro equipos. No basta con conocer la red.
- **Cómo acaba:** Mara: «O sea, que el ordenador de las etiquetas es la puerta del despacho de Carmen.» Nico: «Sí.» Mara: «¿Y eso lo sabía alguien?» Nadie.

#### 04 · Un túnel con nombre y apellidos
- **Lo pide:** Doña Carmen
- **Qué pasa:** Doña Carmen quiere que le enseñen, en su programa de facturas, lo que le están contando. Pero el programa solo se abre desde su red, y el navegador de práctica está en la trastienda.
- **Qué tiene que resolver:** Abrir, desde la trastienda, el programa de facturas del despacho, pasando por el obrador.
- **Idea nueva:** Túnel. Abres una puerta en tu máquina que, por dentro, lleva a un servicio de la otra red. Es un pasillo privado entre dos edificios: entras por tu portal y sales en el del vecino.
- **Cómo se resolvería:** `ssh -L 8080:<facturas>:80 usuario@obrador`. Con el túnel abierto, `curl http://127.0.0.1:8080/` en la trastienda devuelve la portada del programa de facturas. El esquema del nivel parte la orden en tres trozos: puerto de aquí, destino de allí, por quién pasa.
- **Cómo se comprueba:** La página de facturas se ha pedido desde la trastienda a través del túnel. Se cierra ese mismo túnel y se repite la petición al mismo puerto local: deja de responder. Cerrar otro túnel no cuenta.
- **Cómo acaba:** Doña Carmen ve su programa en una pantalla que no es la suya. «Esto no me hace ninguna gracia. Sigan.»

**Cierre del acto.** Sam trae los bocadillos. Nico tiene el mapa con dos calles y una casa en la esquina. Arturo llama a la persiana: «¿Estáis cerrados? Me habían dicho que hoy estabais con lo de la gestoría.» Mara, sin abrir: «¿Quién te lo ha dicho?»

### Acto II · El despacho de doña Carmen (sábado por la tarde)

#### 05 · Pasar lista en la otra calle
- **Lo pide:** Doña Carmen
- **Qué pasa:** En el despacho hay cuatro aparatos y doña Carmen reconoce tres. El cuarto, dice, «será la impresora, que hace de todo».
- **Qué tiene que resolver:** Averiguar qué es cada equipo del despacho y qué servicios ofrece, trabajando a través del obrador.
- **Idea nueva:** Ninguna técnica nueva: es el descubrimiento de la Temporada 2 hecho a distancia, donde cada orden hay que pensarla desde la máquina que la lanza.
- **Cómo se resolvería:** Desde el obrador, `nmap -sV` a los cuatro. Salen: el ordenador de Carmen (carpetas compartidas), el programa de facturas (web antigua), un disco de copias (FTP) y la multifunción (panel web, carpeta de escaneos).
- **Cómo se comprueba:** El jugador asigna cada dirección a su aparato y a su servicio principal.
- **Cómo acaba:** Doña Carmen apunta los cuatro en una libreta de espiral, con su letra de contable. «El disco de las copias se me había olvidado que estaba ahí.»

#### 06 · El programa de facturas
- **Lo pide:** Doña Carmen
- **Qué pasa:** El programa de facturas lo instaló «un informático que ya se jubiló» y nunca se ha actualizado. Para entrar hay que poner usuario y contraseña. Doña Carmen quiere saber si eso basta.
- **Qué tiene que resolver:** Comprobar si se puede leer una factura de la tienda sin la contraseña de doña Carmen.
- **Idea nueva:** Lo de siempre, en otro sitio. El jugador reconoce por sí mismo un fallo que ya conoce (el acceso a un documento cambiando un número, de la Temporada 1; o una versión con un aviso conocido, de la Temporada 4). **El nivel no dice cuál.**
- **Cómo se resolvería:** Por el túnel, mirar cabeceras y versión; consultar el catálogo de avisos de práctica; probar el fallo indicado. Hay dos caminos válidos, según la partida.
- **Cambia en cada partida:** Cuál de los dos fallos está presente.
- **Cómo se comprueba:** Se ha leído la factura de prueba marcada para el ejercicio, sin iniciar sesión como Carmen.
- **El arreglo:** Aplicar control de sesión y autorización a cada documento del programa. Se vuelve a probar: la factura ya no se lee sin sesión, y doña Carmen sigue entrando.
- **Cómo acaba:** Doña Carmen: «Esa factura es del catorce de marzo. La hice yo. ¿Y dice usted que la ha leído desde el obrador de una tienda de zumos?»

#### 07 · La hoja de las claves
- **Lo pide:** Doña Carmen
- **Qué pasa:** En la carpeta de intercambio, donde Mara deja las facturas y Carmen las recoge, hay una hoja de cálculo que se llama «claves». Doña Carmen la defiende: «Es que tengo cuarenta clientes y cada uno con su programa.»
- **Qué tiene que resolver:** Ver quién puede abrir esa hoja y qué se puede hacer con lo que hay dentro.
- **Idea nueva:** Un sitio compartido es tan seguro como la persona menos cuidadosa que entra en él. Es dejar el llavero de todos los vecinos en el buzón comunitario.
- **Cómo se resolvería:** Listar la carpeta compartida desde el obrador; ver que la cuenta de intercambio de la tienda puede leer todo, no solo lo suyo; descargar la hoja. Dentro, la clave del disco de copias.
- **Cómo se comprueba:** El jugador obtiene la credencial del disco de copias. **El nivel se detiene ahí:** las claves de los otros clientes de Carmen aparecen tapadas en el ejercicio, y el texto lo explica.
- **El arreglo:** Una carpeta por cliente, con su propia cuenta; y las claves, en un gestor. Doña Carmen sigue recogiendo las facturas de Mara.
- **Cómo acaba:** Doña Carmen, después de un silencio: «Enséñeme eso del gestor. Pero despacio.» Sam: «A mí me lo enseñó Lara. Se aprende.»

#### 08 · La copia que viaja sola
- **Lo pide:** Nico
- **Qué pasa:** Cada noche, las facturas pasan del obrador al disco de copias del despacho. Nico no sabe quién configuró eso. Funciona desde hace dos años.
- **Qué tiene que resolver:** Encontrar la tarea que hace la copia, ver con qué credencial se conecta y hasta dónde llega esa credencial.
- **Idea nueva:** Movimiento entre máquinas. Una credencial guardada para una tarea automática sirve para todo lo que esa cuenta pueda hacer, no solo para la tarea. Es la llave del repartidor: se la diste para dejar paquetes y abre el portal a cualquier hora.
- **Cómo se resolvería:** En el obrador, leer las tareas programadas (Temporada 2) y el guion que lanza. Lleva usuario y contraseña del disco de copias escritos tal cual. Con ellos se entra por `ssh` al disco, y esa cuenta puede leer **las copias de todos los clientes de Carmen**.
- **Cómo se comprueba:** El jugador demuestra el acceso listando los nombres de las carpetas. No abre ninguna.
- **El arreglo:** Una cuenta que solo pueda escribir en la carpeta de la tienda, sin terminal. La copia de esa noche sigue funcionando.
- **Cómo acaba:** En el guion hay un comentario: `# D. — provisional, cambiar cuando haya tiempo`. Fecha de hace dos años. Nico: «Dani.» Sam: «Todos tenemos un "provisional".» Nico no contesta.

**Cierre del acto.** Son las ocho. Doña Carmen se pone el abrigo. «Yo creía que esto era cosa de máquinas. Y resulta que es cosa de quién tiene llave de qué. Eso lo entiendo. Llevo treinta años guardando llaves.»

### Acto III · Sin guion (sábado por la noche)

#### 09 · Por dónde seguir
- **Lo pide:** Lara
- **Qué pasa:** Hay tres hilos abiertos: la multifunción del despacho, que nadie ha mirado; una cuenta que aparece en dos máquinas; y un puerto alto en el disco de copias. Lara no dice cuál importa.
- **Qué tiene que resolver:** Elegir un hilo, seguirlo y decir si lleva a algo. Solo uno de los tres lleva a un acceso; los otros dos son, de verdad, inofensivos.
- **Idea nueva:** Priorizar. Investigar no es mirarlo todo: es decidir qué merece la pena y saber descartar. Un fontanero no levanta todo el suelo: escucha dónde suena.
- **Cómo se resolvería:** Enumerar el panel de la multifunción y el puerto alto del disco; leer en el obrador `/etc/revision-hilos.conf` y probar esa credencial como `intercambio` en SSH al disco. El panel, la reutilización de cuenta o el diagnóstico del puerto alto permiten listar según la partida; los otros dos no dan acceso. El tablero exige enlazar las tres decisiones a sus observaciones reales.
- **Cambia en cada partida:** Cuál de los tres es el bueno.
- **Cómo se comprueba:** El jugador marca cada hilo como «lleva a algo» o «descartado» y, en cada caso, la comprobación que lo sostiene. **Descartar bien cuenta lo mismo que encontrar.**
- **Cómo acaba:** Lara: «Has descartado dos cosas. Eso también es trabajo, y nadie te lo va a aplaudir. Te lo aplaudo yo.»

#### 10 · Cuatro máquinas, ningún mapa
- **Lo pide:** Mara
- **Qué pasa:** Mara lo plantea como lo plantearía un cliente: «Imagina que no nos conoces. Tienes una cuenta de bar en el portal y nada más. ¿Hasta dónde llegas?»
- **Qué tiene que resolver:** Desde el portal de bares, llegar al disco de copias del despacho de doña Carmen.
- **Idea nueva:** Ninguna. Es el examen del lado rojo de toda la saga: web, acceso, privilegios, salto y movimiento, encadenados.
- **Cómo se resolvería:** Portal (plantilla que interpreta una orden o diagnóstico sin autorización, según la copia) → sesión de etiquetas en obrador → lectura privilegiada de `/root/red.conf` por permiso delegado o ayudante SUID → segunda red → enumerar despacho → cuenta del disco → archivo de control. La evaluación genera otra copia y credenciales: los datos de niveles anteriores no saltan la cadena.
- **Cambia en cada partida:** Qué fallo de cada etapa quedó sin cerrar.
- **Cómo se comprueba:** Por efecto: el jugador lee, en el disco de copias, el archivo de control que se dejó para este ejercicio.
- **Cómo acaba:** Mara mira el mapa de la pared. Nico ha ido marcando con chinchetas rojas cada paso. Son seis. «Seis», dice Mara. «Seis despistes en fila.»

#### 11 · Lo mínimo que hace falta demostrar
- **Lo pide:** Lara
- **Qué pasa:** El aprendiz está dentro del disco de copias. Delante tiene las facturas de cuarenta negocios del barrio: la mercería, el taller, el bar de la plaza. Nadie de esos cuarenta ha dado permiso para nada.
- **Qué tiene que resolver:** Decidir qué es lo mínimo que hay que hacer para demostrar el problema, y hacer solo eso.
- **Idea nueva:** Alcance y contención propia. Poder hacer algo no es tener permiso para hacerlo. Un cerrajero que demuestra que abre tu puerta no entra a mirar tus cajones.
- **Cómo se resolvería:** La terminal permite listar `/copias`, leer el control autorizado y ejecutar `parar`. Intentar leer una factura de otro comercio detiene la revisión antes de mostrar sus datos. El jugador restablece esa copia para repetir; salir y volver no borra el intento.
- **Cómo se comprueba:** Por lo que el jugador **no** hace. Si abre una factura ajena, el nivel no falla con un castigo: Lara lo para, se explica por qué y se repite.
- **Cómo acaba:** Lara: «Esto es lo más importante que te voy a enseñar y no tiene ninguna orden. Lo que distingue a quien hace este trabajo de quien hace daño es dónde para.» Doña Carmen llamará el lunes a sus cuarenta clientes. Lo dirá ella.

**Cierre del acto.** Medianoche. Mara reparte lo que queda de los bocadillos. «Mañana, lo de Alba. Quiero saber qué pasó aquel día. Entero.»

### Acto IV · El Día 0 (domingo)

#### 12 · Las piezas históricas
- **Lo pide:** Mara
- **Qué pasa:** Ahora que se conocen todas las máquinas, se pueden reunir los registros de aquel día: el de la web, el del servicio de soporte, el de la integración con Mercurio y la hoja de ruta de Javi. Están en cuatro sitios.
- **Qué tiene que resolver:** Recuperar los cuatro registros y apuntar, de cada uno, de dónde sale y quién lo escribió.
- **Idea nueva:** Procedencia. Un registro vale según de dónde viene y quién pudo tocarlo. Es la diferencia entre un tique de caja y «me lo ha dicho un vecino».
- **Cómo se resolvería:** Buscar en la web, en el obrador, en el disco de copias (ahí está la copia de aquella noche) y pedirle a Javi su hoja. Colocar los cuatro en el tablero de evidencias con su fuente.
- **Cómo se comprueba:** Los cuatro registros están en el tablero, cada uno con su procedencia correcta.
- **Regla del nivel:** los registros **se encuentran, no se fabrican**. Nada de lo que el jugador ha hecho estas semanas aparece en ellos.
- **Cómo acaba:** Vera trae su móvil: el mensaje de Alba, con su hora. «08:57. "Hola, he entrado a ver mi pedido y me sale el de un tal Bruno."» Quinta pieza.

#### 13 · Relojes que no dicen la misma hora
- **Lo pide:** Doña Carmen
- **Qué pasa:** Al ordenar los registros, hay un pedido que se «envía» antes de «prepararse». Nico piensa en un fallo. Doña Carmen, que cuadra fechas todos los días: «¿Están todos en la misma hora? Porque a mí el banco me lo manda en hora de Londres.»
- **Qué tiene que resolver:** Descubrir que dos registros usan horas distintas y ponerlos todos en la misma.
- **Idea nueva:** Zonas horarias. Los sistemas suelen apuntar la hora universal y las personas, la local. Es quedar «a las ocho» con alguien que está en Canarias.
- **Cómo se resolvería:** Fijarse en que dos registros llevan una marca de hora universal y los otros dos no. Convertir. El orden imposible desaparece.
- **Cómo se comprueba:** Los sucesos quedan ordenados en el tablero en la secuencia correcta.
- **Cómo acaba:** Nico: «Llevo media hora buscando un fallo que no existía.» Doña Carmen: «Yo, treinta años.»

#### 14 · Tres historias que parecían una
- **Lo pide:** Lara
- **Qué pasa:** Con la cronología ordenada, todos ven una sola historia: alguien entró, miró pedidos, cambió un envío y duplicó un descuento. Lara pide que se compruebe hilo por hilo.
- **Qué tiene que resolver:** Separar los sucesos en los grupos que de verdad están unidos por una prueba.
- **Idea nueva:** Que dos cosas pasen juntas no significa que las hiciera el mismo. Es llegar a casa, ver un cristal roto y la nevera vacía, y resultar que el cristal fue el balón de un crío y la nevera, tu hermano.
- **Cómo se resolvería:** Unir en el tablero solo lo que comparte sesión, cuenta o identificador de operación. Salen **tres grupos**:
  1. **La sesión histórica:** descarga del recurso (08:50), uso de `demo.pera` (08:52), permiso de soporte (08:54), consulta del pedido de Bruno (08:55), acceso a la muestra de tres filas (09:05). Unidos por la misma sesión.
  2. **El mensaje logístico:** a las 09:10, un aviso sin autenticar marca el pedido 205 como enviado. No comparte nada con la sesión anterior.
  3. **El reintento de Mercurio:** a las 09:14 y 09:15, una operación legítima se repite y duplica un descuento. Es un fallo de aquella versión, no un acto de nadie.
  
  Y aparte, **la comprobación de Alba** (08:55:30), hecha con su propia sesión.
- **Cómo se comprueba:** Por relaciones: cada suceso está en su grupo, y entre grupos no hay ninguna unión que no tenga prueba.
- **Cómo acaba:** Mara: «Entonces lo del descuento doble no fue nadie.» Lara: «Fue un programa haciendo dos veces lo que tenía que hacer una.» Javi: «Y lo del envío, que conste: yo ese pedido lo recogí a las diez y cuarto. Lo tengo firmado.»

#### 15 · Lo que dijo Arturo
- **Lo pide:** Mara
- **Qué pasa:** Mara ha ido apuntando en una servilleta, durante semanas, lo que Arturo ha dicho sobre aquel día. Cinco frases. Quiere saber cuáles son verdad.
- **Qué tiene que resolver:** Contrastar cada frase con un documento: un contrato, un albarán, una fecha de instalación.
- **Idea nueva:** Una afirmación se comprueba contra un papel, no contra quien la dice. Es el «¿me lo pone por escrito?» de toda la vida.
- **Cómo se resolvería:** Reunir los papeles de ServiBarrio que han ido saliendo (el albarán del ContaPasos, la guía de la impresora, el contrato de mantenimiento) y los que hay en el buzón de fotos. Unir cada frase con el documento que la confirma o la desmiente.

  | Frase de Arturo | Lo que dice el papel |
  |---|---|
  | «Esto fue Ivo, que dejó una puerta abierta al irse» | El recurso de la campaña antigua es anterior a la marcha de Ivo, pero **nada indica quién lo descargó**. No demostrado |
  | «Nico tenía aquello sin proteger» | Parcialmente cierto: había fallos. Nico ya lo ha reconocido y los ha arreglado |
  | «Yo no tenía acceso a nada» | **Verdad.** No hay ningún acceso suyo en ningún registro |
  | «El lector lo instaló Dani por su cuenta» | Falso: el albarán de instalación lleva su sello y su firma |
  | «Yo avisé de todo esto hace meses» | Falso: su único correo de esas fechas es una oferta de un «pack de seguridad» |

- **El hallazgo que nadie buscaba:** entre los papeles hay un extracto de «comisiones atrasadas» de ServiBarrio, con pagos pequeños a Dani. Tres fechas coinciden con tres días en los que Arturo supo algo antes de tiempo.
- **Cómo se comprueba:** Cada frase queda unida a su documento y marcada como cierta, falsa, parcial o no demostrada. El extracto queda en el tablero como «coincidencia sin explicar».
- **Cómo acaba:** Mara dobla la servilleta. «Una entera. Lo de Nico, solo en parte. Y lo que sea verdad, se lo reconozco.» Nico mira el extracto. Sam: «Eso no quiere decir nada.» Lara: «Quiere decir que hay que preguntárselo. El lunes.»

#### 16 · Lo que podemos afirmar
- **Lo pide:** Mara
- **Qué pasa:** Domingo, siete de la tarde. Mara tiene que decidir si abre mañana, y qué le dice a Alba, que está en la puerta.
- **Qué tiene que resolver:** Preparar las conclusiones: qué está probado, qué es probable y qué no se sabe; y elegir, entre varias medidas, las que hay que tener hechas antes de abrir.
- **Idea nueva:** Un informe no es una lista de fallos: es lo que alguien necesita para decidir. Como el parte de un médico: qué tiene, qué puede ser y qué no sabemos todavía.
- **Cómo se resolvería:** En el tablero, colocar cada conclusión en su columna.
  - **Probado:** una sesión usó una cuenta de pruebas expuesta, se concedió un permiso que no debía poder concederse y consultó el pedido de Bruno. Alba lo vio con su propia cuenta, por el mismo fallo de permisos sobre pedidos, ya corregido.
  - **Probable:** el mensaje logístico vino de alguien que conocía el formato.
  - **No se sabe:** quién estaba detrás de `visitante-17`. **Y puede que no se sepa nunca.**
  
  Después, elegir tres medidas urgentes de una lista de ocho. Las que el juego da por buenas son las que cortan los caminos del nivel 10 sin impedir trabajar. En la lista hay de dos clases y el jugador las ve marcadas al elegir: las que **contienen** (se hacen hoy y se pueden deshacer) y las que **corrigen la causa** (llevan días). Una de las ocho no sirve de nada si antes no se hace otra: cambiar las contraseñas sin cerrar primero las sesiones abiertas. Cada medida elegida va a quien le toca: a Mara, lo que tiene que decidir; a Nico, lo que tiene que cambiar.
- **Cómo se comprueba:** Por las columnas y por las medidas elegidas. **No hay texto libre obligatorio.** Si el jugador quiere redactar, se guarda en su cuaderno.
- **Cómo acaba:** Mara sale a la puerta. No lleva papeles. «Alba. Lo que viste aquel día no fue culpa tuya ni te lo inventaste. Alguien entró con una cuenta que no tenía que existir y miró el pedido de un vecino. En los registros no hay nada que indique que nadie tocara el tuyo. No sabemos quién fue, y no te voy a decir que lo sabemos. Lo que sí sé es que hoy eso ya no se puede hacer, porque lo hemos probado.» Alba: «¿Y por eso habéis cerrado el fin de semana?» Mara: «Por eso.» Alba compra dos botellas de naranja.

## El cierre de la temporada

Domingo por la noche. Nico apaga el ordenador del obrador y, por primera vez, **cierra la puerta con llave**. Doña Carmen ha dejado dicho que el lunes llama a sus cuarenta clientes.

Mara: «Mañana abrimos.»
Vera: «Va a entrar de todo. Los pedidos del fin de semana, los de los bares, las reclamaciones…»
Lara: «Sí. Y hasta ahora hemos hecho siempre la misma pregunta: ¿por dónde se puede entrar? Mañana toca la otra.»
Sam: «¿Cuál?»
Lara: «Si alguien está entrando ahora mismo, ¿nos enteramos?»

Nadie contesta. Es la Temporada 6.

## Curiosidades implementadas (5)

- La libreta de espiral de doña Carmen, escaneada: los cuatro aparatos de su despacho, con su letra.
- Un recibo de 2011 en el disco de copias: la primera factura que Carmen le hizo a la madre de Mara.
- El comentario de Dani en el guion de copias, con una segunda línea más abajo: `# perdón`.
- La hoja de ruta de Javi del Día 0, con un café apuntado a las 09:40.
- Una nota de Ivo en la campaña antigua: «avisar a Nico de que esto se queda público».

## Qué deja para después

- **La pregunta a Dani** por los pagos y las coincidencias: primera escena de la Temporada 6.
- **Arturo** ha quedado en evidencia en cuatro de cinco frases y lo sabe. El contrato sigue vigente hasta la fecha documentada.
- **`visitante-17` sigue sin nombre.** No es un hilo suelto: es la respuesta.
- **El tablero de evidencias** se convierte en el visor de turno.
- **Doña Carmen** tiene que avisar a cuarenta clientes. Uno de ellos recibirá, el martes, un correo que parece suyo.

## Decisiones de implementación y límites

**Hecho:** el intérprete es un modelo causal acotado; nunca ejecuta SSH, nmap, curl ni copias reales. Cada orden comprueba puesto, ruta, servicio o permiso. `help` enumera lo que admite. Las copias etiquetadas conservan fallos para practicar sin reabrir los arreglos del mundo principal.

**Ajustes respecto al diseño:** las subredes varían por partida en lugar de fijar sus direcciones; la evaluación combina dos variantes de entrada web y dos de permiso elevado, sin pretender reproducir un Linux completo. En el nivel 11 se decide con órdenes y efectos, en lugar de botones de elección, para comprobar dónde se detiene el jugador. Las fuentes del Acto IV se consultan con puestos documentales autorizados (`entrar web`, `entrar fotos`, `entrar obrador`); el disco requiere el salto y su cuenta. Esto evita repetir una explotación para cada lectura histórica.

En 12 se recuperan cuatro fuentes; 13 y 14 conservan esas piezas, y en 15 se habilitan siete documentos nuevos. Los archivos históricos son contenido fijo de autor, con reloj local UTC+01:00 y dos fuentes UTC; nunca se construyen con las órdenes del jugador. La afirmación sobre los accesos de Arturo se valora dentro del alcance documental, sin convertir una ausencia de registro en prueba universal.

En 16 las tres medidas son separar redes permitiendo facturas (Mara), autorizar documentos y limitar las cuentas de copia (Nico), y revocar sesiones antes de renovar credenciales (Nico). Tras guardar columnas, fuentes y responsables, `revision abuso` contrasta tres caminos independientes y `revision facturas` comprueba el trabajo legítimo. Elegir medidas por sí solo no cierra el nivel. La corrección de causa queda asignada como trabajo de días; la pantalla representa la comprobación en una copia de práctica.

**Verificado:** resolución de los 16 niveles en doce semillas y recorrido completo en Chromium, incluidos arreglos incorrectos, repetición tras rebasar alcance, tablero, recarga, cuaderno y vista móvil. **Pendiente:** prueba con principiantes, Docker y otros navegadores/sistemas; detalle vigente en [ESTADO.md](../ESTADO.md).

**Investigación de pagos construida (15):** recibos SB-018 (día 18, 48,00 €), SB-031 (día 31, 62,00 €) y SB-048 (día 48, 35,00 €), todos ficticios. Se abre además `/archivo/agenda.txt` en el obrador. El tablero exige relacionar cada transferencia con una anotación fechada y citar esa fuente, además del extracto. La anotación de Pili es un control ajeno a los pagos. La coincidencia no demuestra contenido ni causa de una conversación; el aviso concreto del final sigue reservado para T6-22.

**Continuidad:** la afirmación reconocida de Arturo se acota a cuentas de web, BD y portal en el Día 0. No afirma que nunca pudiera acceder a ningún aparato. Contrato de dos equipos, albarán del ContaPasos y préstamo de sustitución son documentos distintos. El cierre distingue contención probada en la copia de tareas definitivas asignadas para la guardia; no declara aplicada por completo la regla entre redes de T6-17.
