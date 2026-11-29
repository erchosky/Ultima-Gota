# Temporada 4 · La puerta del obrador

> **Documento de autor.** Contiene las soluciones. No se muestra al jugador ni se sirve desde el juego.

**Estado: hecha y jugable.** 20 niveles en cinco actos. Semanas 5 y 6 de la historia.

## De qué va

El portal de bares funciona y entran pedidos cada día. Para que funcione, el portal habla con otras cosas de la tienda: pide etiquetas al servicio de impresión, guarda copias y avisa a la PDA de Javi. Todo eso vive en un ordenador pequeño que hay en el obrador, detrás de una puerta que casi nunca se cierra.

Al final de la Temporada 3, Nico hizo la pregunta: *si alguien llega a la página de Mara, ¿puede llegar al ordenador donde está el portal?* Mara quiere la respuesta antes de conectar nada más. Y hay una segunda pregunta en el aire: Dani dejó por escrito qué arreglaría. ¿Se le deja?

**El título tiene dos sentidos.** La puerta del obrador es la puerta física que se queda abierta, y es el paso de «tengo un fallo en una web» a «estoy dentro de la máquina».

**Es el núcleo del temario de iniciación en pruebas de intrusión:** enumerar un servicio, encontrar una debilidad conocida, conseguir acceso, orientarse dentro, sacar credenciales y subir de privilegios.

## Qué sabe el jugador al entrar y al salir

- **Al entrar:** las Temporadas 2 y 3. Terminal, red, peticiones, cookies, inyección.
- **Al salir:** entender cómo una web llega a servicios internos (orígenes, peticiones forzadas, peticiones hechas por el servidor), buscar fallos conocidos de una versión, orientarse con una cuenta de servicio, reconocer y romper resúmenes de contraseñas débiles, y cuatro formas clásicas de subir de privilegios en Linux. Y saber cerrar cada una.

## Cómo se juega

Las dos herramientas a la vez, en pestañas del mismo escenario (`Obrador`): el **portal de práctica** (peticiones `GET`/`POST`, selector de origen y sesión, vistas **Página** y **Red**) y la **terminal**, conectadas a la misma red simulada en memoria. Un nivel puede empezar en el portal y acabar en la terminal.

**Cómo se comprueba.** **Completar por efecto**, sin clave final (`UG-`). El servidor comprueba el estado demostrado sobre el escenario (`proof`: haber leído tal archivo como tal usuario, haber cambiado tal dato ficticio).

**Subir de privilegios no es que el indicador diga `root`.** Cada nivel pide una consecuencia concreta sobre datos ficticios: leer el archivo de turnos que solo ve gerencia, reiniciar la cola de etiquetas, ver la copia de anoche.

**El arreglo se aplica y se vuelve a comprobar.** Al elegir la corrección en el cuestionario de arreglo (`patched`), el escenario cambia y el jugador repite las dos comprobaciones: lo indebido queda bloqueado (`blocked`) y lo legítimo sigue funcionando (`legitimate`).

## Cómo funciona el motor (`services/obrador/`)

- **Escritura acotada** en la terminal (`archivo` y redirecciones en `/tmp` y la carpeta personal, por sesión).
- **Varios usuarios con permisos reales** (`portal`, `etiquetas`, `fotos`, `sam`, `gerencia`) y cambio de usuario (`su`, `sudo` con reglas).
- **Programas con efecto:** guiones simulados según reglas declaradas (tarea programada, ayudante con permisos de otro, búsqueda en `$PATH`).
- **Servicios internos dinámicos** por partida (`world.ts`), con direcciones, credenciales y nombres deterministas por campaña y generación.
- **Herramienta de resúmenes** simulada (`resumen`, `diccionario`) con tiempos e identificadores propios por algoritmo.
- **Catálogo local de avisos** (`catalogue.ts`), con identificadores propios (`UG-AVISO-…`).
- **Reloj por escenario** (`reloj`, `reloj avanzar`) para el nivel 14, sin tocar el reloj del sistema.

**Decisión adoptada para el Acto I (niveles 02 y 03):** se construyeron como modelo causal dentro del portal de práctica de `Obrador` (`SeasonFour.tsx` + `services/obrador/lab.ts`), con selector de origen (`portal.ultimagota.test`, `plaza.barrio.test`, `rincon.barrio.test`) y envío o no de sesión, sin ejecutar JavaScript del portal ni usar el puerto auxiliar `4312`. Es más seguro, mantiene portal y terminal en una sola pantalla y queda coherente con la Temporada 3. Las restricciones de destinos del nivel 04 están en [ARQUITECTURA.md](../ARQUITECTURA.md).

## Curva de dificultad

| Acto | Pregunta | Dificultad |
|---|---|---|
| I · Lo que el portal habla por detrás | ¿Con qué se conecta y quién puede aprovecharlo? | Media: conceptos nuevos con demostración |
| II · El servicio de etiquetas | ¿Qué versión es y qué permite? | Media-alta: primera vez que se consigue una terminal ajena |
| III · Lo que se guarda mal | ¿Qué credenciales hay dentro? | Media: técnica sencilla, mucha decisión |
| IV · Subir de usuario | ¿Qué puede hacer esta cuenta que no debería? | Alta: cuatro técnicas y una sin guía |
| V · Cerrar bien | ¿Se arregla sin romper el trabajo? | Alta: el último nivel encadena toda la temporada |

## Progresión misión a misión

Escalones y estilos explicados en [TEMPORADAS.md](../TEMPORADAS.md) y [DISENO-DE-EJERCICIOS.md](../DISENO-DE-EJERCICIOS.md).

| # | Misión | Escalón | Estilo | Lo que se aprende, con su nombre |
|---|---|---|---|---|
| 01 | El mapa de Javi | 3 | Sala guiada | Arquitectura: qué servicio habla con cuál |
| 02 | La página del bar de la plaza | 3 | Sala guiada | Mismo origen y CORS mal configurado |
| 03 | Un pedido que Tere no hizo | 4 | Hallazgo de tienda | Petición forzada entre sitios (CSRF) |
| 04 | El comprobador de enlaces | 4 | Hallazgo de tienda | Petición hecha por el servidor (SSRF) |
| 05 | El servicio se presenta | 3 | Nivel de wargame | Enumeración de un servicio interno |
| 06 | El cuaderno de fallos conocidos | 3 | Sala guiada | Buscar vulnerabilidades conocidas de una versión |
| 07 | La plantilla que obedece | 4 | Máquina sin guion | Ejecución de órdenes por inyección en plantillas; primer acceso |
| 08 | ¿Quién soy aquí? | 3 | Nivel de wargame | Orientación tras entrar (post-explotación) |
| 09 | La copia de las claves | 3 | Sala guiada | Resúmenes (hashes) de contraseñas |
| 10 | El diccionario del barrio | 4 | Nivel de wargame | Ataque de diccionario |
| 11 | La llave bajo el felpudo | 4 | Nivel de wargame | Claves SSH y secretos en configuración |
| 12 | La de siempre, ¿otra vez? | 4 | Nivel de wargame | Probar credenciales encontradas; documentar un resultado negativo |
| 13 | Lo que me dejan hacer | 4 | Sala guiada | Subida de privilegios por permisos delegados (`sudo`) |
| 14 | La tarea de las cuatro | 4 | Nivel de wargame | Subida de privilegios por tarea programada editable |
| 15 | El ayudante con permisos de otro | 4 | Nivel de wargame | Subida de privilegios por programa con permisos de su dueño (SUID) |
| 16 | ¿Qué programa es «copiar»? | 4 | Nivel de wargame | Subida de privilegios por orden de búsqueda (`$PATH`) |
| 17 | Otro encargo, el mismo oficio | 5 | Máquina sin guion | Reconocer el patrón sin guía |
| 18 | La propuesta de Dani | 4 | Repaso | Verificar el arreglo de otro |
| 19 | El recambio de Arturo | 3 | Nivel de wargame | Diagnosticar antes de sustituir |
| 20 | La otra puerta | 5 | Máquina sin guion | Cadena completa: de la web a administrador |

## Los personajes en esta temporada

- **Sam** descubre que su cuenta puede hacer más de lo que necesita y es él quien dice qué necesita de verdad para trabajar. Además, **ya no repite contraseñas**: en el nivel 12 la suya resiste, y se nota.
- **Nico** deja por primera vez la configuración documentada. Recela de Dani.
- **Mara** aprende qué significa «separar funciones» en términos de negocio: si se cae una cosa, no se cae todo.
- **Javi** explica cómo funciona de verdad el reparto: qué confirma la PDA y cuándo.
- **Vera** pidió una función cómoda (previsualizar enlaces) que resulta ser una puerta.
- **Lara** deja al aprendiz elegir el orden desde el Acto IV.
- **Tere** sigue pidiendo. Su pedido de los jueves es el «uso legítimo» que cada arreglo debe conservar.

### Arturo
- Ha montado para el bar de la plaza una «página de comparación de precios» que lee datos del portal desde fuera (nivel 2). No ha roto nada: ha aprovechado una configuración demasiado abierta.
- Cuando el ordenador del obrador se queda sin espacio, dice que «está para tirar» y ofrece uno nuevo con cuota mensual (nivel 19). El jugador demuestra que era un disco lleno de registros del lector.
- Pide una cuenta «de mantenimiento» con todos los permisos «para no molestar».
- **Parece saber** la fecha en la que se va a cambiar la impresora, que solo conocía el equipo. Nadie sabe cómo. (Es Dani, que se lo ha contado a cambio de cobrar un plazo. No se revela todavía.)

### Dani
- Se aplica su propuesta de la Temporada 3 (nivel 18) y **funciona**: el acceso del lector queda cerrado y la impresora, actualizada. El jugador lo comprueba atacando.
- A cambio pide una cuenta de mantenimiento con más permisos de los que necesita. Su explicación es razonable. El jugador mide qué permite esa cuenta.
- Sam le defiende. Nico no. Lara apunta. Mara le paga la factura y le da la cuenta justa.
- **Señal ambigua:** alguien le ve hablando con Arturo en la puerta del bar de la plaza. Dani dice que le estaba reclamando dinero. Es verdad, y no es toda la verdad.

## Ejercicios

### Acto I · Lo que el portal habla por detrás

#### 01 · El mapa de Javi
- **Lo pide:** Javi
- **Qué pasa:** A Javi le llega en la PDA un pedido «listo» antes de que Sam haya impreso las etiquetas. Quiere saber quién avisa a quién.
- **Qué tiene que resolver:** Dibujar qué piezas hablan entre sí cuando Tere hace un pedido: portal, servicio de etiquetas, copias, aviso a la PDA.
- **Idea nueva:** Una aplicación no es una sola cosa: son varios servicios que se piden favores. Como una cocina con pase: sala, cocina y reparto.
- **Cómo se resolvería:** Hacer un pedido en el portal y mirar en Red qué responde; leer en la terminal la configuración del portal y ver a qué direcciones internas llama; comprobar con `curl` desde el obrador que esos servicios existen y que desde fuera no se alcanzan.
- **Cómo se comprueba:** El jugador relaciona cada paso del pedido con el servicio que lo atiende.
- **Cómo acaba:** El mapa de la pared gana una hoja nueva. Javi: «O sea, que a mí me avisa el portal, no Sam.»

#### 02 · La página del bar de la plaza
- **Lo pide:** Tere
- **Qué pasa:** Tere ha entrado a una página que le pasó el del bar de la plaza, «un comparador de precios que le ha hecho Arturo», y allí salían sus propios pedidos de Última Gota.
- **Qué tiene que resolver:** Demostrar que una página de otro sitio puede leer los pedidos de Tere mientras ella tiene la sesión abierta.
- **Idea nueva:** El mismo origen. El navegador no deja que una web lea lo de otra, salvo que la otra diga «a esta sí». Como dejar que el vecino recoja tu correo: si se lo permites a cualquiera, cualquiera lo recoge.
- **Cómo se resolvería:** Ver en Red las cabeceras de la respuesta de pedidos: permite cualquier origen y con credenciales. Desde la página de práctica «de fuera», pedir los pedidos y ver que se leen.
- **Cómo se comprueba:** La petición sale desde el otro origen, con la sesión de Tere, y el contenido se lee.
- **El arreglo:** Permitir solo los orígenes propios. Se vuelve a probar: la petición llega, pero la página de fuera ya no puede leer la respuesta. Tere sigue viendo sus pedidos en el portal.
- **Cómo acaba:** Arturo: «Yo solo he usado lo que estaba abierto.» Lara: «Eso es exactamente lo que has hecho.»

#### 03 · Un pedido que Tere no hizo
- **Lo pide:** Tere
- **Qué pasa:** Le ha llegado un pedido de quince cajas a una dirección que no es su bar. Jura que ella solo abrió un enlace de «ofertas para hostelería».
- **Qué tiene que resolver:** Demostrar que otra página puede hacer que el navegador de Tere envíe un cambio al portal sin que ella lo vea.
- **Idea nueva:** Petición forzada. Leer y hacer son cosas distintas: aunque la otra página no pueda leer la respuesta, la petición sale con tu sesión. Es firmar un papel que alguien te pone delante entre otros.
- **Cómo se resolvería:** Ver que cambiar la dirección de entrega es una petición sin ningún dato que solo conozca el portal. Preparar en la página de práctica un formulario que la envíe solo. Abrirla con la sesión de Tere y comprobar el cambio.
- **Cómo se comprueba:** La dirección guardada ha cambiado y el origen de la petición era otro.
- **El arreglo:** Un valor de un solo uso en cada formulario y comprobar de dónde viene la petición. La página de fuera falla; Tere cambia su dirección sin problema.
- **Cómo acaba:** Tere: «Entonces no fui yo. Bueno, fui yo, pero sin querer.»

#### 04 · El comprobador de enlaces
- **Lo pide:** Vera
- **Qué pasa:** Vera pidió que, al pegar la web de un bar en su ficha, el portal enseñara una vista previa. Funciona. Sam ha pegado por error una dirección interna y ha salido el panel del servicio de etiquetas.
- **Qué tiene que resolver:** Usar la vista previa para leer algo que solo debería verse desde dentro de la tienda.
- **Idea nueva:** Cuando le das una dirección a un servidor y él la visita por ti, la visita **desde dentro**. Es mandar al recadero a un sitio donde a ti no te dejan entrar.
- **Cómo se resolvería:** Probar la vista previa con una web normal; después con la dirección interna del servicio de etiquetas que salió en el nivel 1. Leer su página de estado.
- **Cómo se comprueba:** El contenido interno aparece en la respuesta del portal.
- **El arreglo:** Lista de destinos permitidos y sin seguir redirecciones. La dirección interna se rechaza; la web del bar de Tere sigue teniendo vista previa.
- **Cómo acaba:** Vera: «Yo solo quería que quedara bonito.» Nico: «Y queda. Lo que no puede es salir a pasear por dentro.»

**Cierre del acto.** Mara: «Tres cosas en una semana, y las tres entraban por la web.» Lara: «Y las tres llegaban al mismo sitio: el ordenador del obrador.»

### Acto II · El servicio de etiquetas

#### 05 · El servicio se presenta
- **Lo pide:** Nico
- **Qué pasa:** El servicio de etiquetas lo instaló Dani hace un año y nadie lo ha actualizado. Nico no sabe ni qué versión es.
- **Qué tiene que resolver:** Averiguar qué programa es, qué versión y qué funciones ofrece, sin romper nada.
- **Idea nueva:** Enumerar antes de probar. Una versión es una pista, no una condena.
- **Cómo se resolvería:** `nmap -sV` al servicio desde el obrador, `curl -I`, y leer su página de ayuda y su archivo de versión.
- **Cómo se comprueba:** El jugador identifica nombre, versión y la función de plantillas.
- **Cómo acaba:** Nico: «Uno punto dos. Van por la tres.»

#### 06 · El cuaderno de fallos conocidos
- **Lo pide:** Lara
- **Qué pasa:** Lara tiene una carpeta con avisos de seguridad de los programas que usa la tienda. Quiere que el aprendiz aprenda a buscar en ella.
- **Qué tiene que resolver:** Encontrar, entre decenas de avisos, el que afecta a esa versión exacta y entender qué permite.
- **Idea nueva:** Los fallos de los programas se publican. Quien defiende y quien ataca leen la misma lista. Es el tablón de avisos de retirada de productos.
- **Cómo se resolvería:** Buscar en el catálogo local por nombre de programa, filtrar por versión y leer el aviso. Hay avisos de otras versiones y de programas parecidos.
- **Cómo se comprueba:** El jugador elige el aviso correcto. Los otros no aplican y el texto explica por qué.
- **Cómo acaba:** Lara: «Buscar esto cada mes es la mitad de defender.»

#### 07 · La plantilla que obedece
- **Lo pide:** Sam
- **Qué pasa:** Sam hizo una plantilla de etiqueta con la fecha y, al probar cosas raras, la etiqueta salió con el nombre del ordenador impreso.
- **Qué tiene que resolver:** Conseguir, a través de una plantilla de etiqueta, que el servicio ejecute una orden y devuelva el resultado.
- **Idea nueva:** Si un programa trata un dato como una instrucción, quien escribe el dato da las órdenes. Es lo mismo que la comilla de Tere, en otro sitio.
- **Cómo se resolvería:** Seguir el aviso del nivel anterior: la plantilla admite una expresión que el servicio evalúa. Empezar con una inocua (la fecha), después una que lea un archivo del servicio.
- **Cómo se comprueba:** El resultado de la orden aparece en la etiqueta generada, ejecutada como el usuario del servicio.
- **El arreglo:** Actualizar a la versión que no evalúa expresiones. La plantilla con fecha de Sam sigue funcionando.
- **Cómo acaba:** Sam: «He hackeado la impresora con una etiqueta de mermelada.»

#### 08 · ¿Quién soy aquí?
- **Lo pide:** Lara
- **Qué pasa:** Ya se pueden ejecutar órdenes como el servicio. Antes de seguir, hay que saber dónde se está.
- **Qué tiene que resolver:** Averiguar con qué usuario se trabaja, qué puede leer y qué no, y encontrar la configuración del servicio.
- **Idea nueva:** Entrar no es el final. Lo primero dentro es orientarse: quién soy, dónde estoy, qué veo.
- **Cómo se resolvería:** `whoami`, `id`, `hostname`, `ls -la` en su carpeta, buscar archivos de configuración legibles. Encontrar las credenciales con las que el servicio habla con la base de datos.
- **Cómo se comprueba:** El jugador localiza el archivo de configuración y lo lee con la cuenta del servicio.
- **El arreglo (añadido al implementar):** Retirar el secreto exportable y conservar la autenticación interna del servicio. Al comprobar después, el secreto deja de estar expuesto y la base sigue conectada.
- **Cómo acaba:** Lara: «Eres el usuario "etiquetas". De momento, eso es todo lo que eres.»

**Cierre del acto.** Viernes. La tienda vende. Sam imprime catorce etiquetas con la impresora prestada por Arturo, que funciona mejor que la vieja. Nadie lo dice en voz alta.

### Acto III · Lo que se guarda mal

#### 09 · La copia de las claves
- **Lo pide:** Nico
- **Qué pasa:** Con las credenciales del nivel anterior se puede leer una copia antigua de la tabla de usuarios. Las contraseñas no están en claro: son cadenas raras de distinta longitud.
- **Qué tiene que resolver:** Distinguir qué tipo de resumen es cada una y cuáles están mejor guardadas.
- **Idea nueva:** Un resumen (hash) es una huella: de la contraseña sale la huella, de la huella no se vuelve a la contraseña. Pero hay huellas rápidas de calcular y huellas lentas, y eso lo cambia todo.
- **Cómo se resolvería:** Mirar longitud y forma de cada resumen, usar la herramienta de identificación y agruparlos: los antiguos, rápidos y sin sal; los nuevos, lentos y con sal.
- **Cómo se comprueba:** El jugador clasifica correctamente las cuentas.
- **Cómo acaba:** Nico: «Las viejas son de cuando lo montó Ivo. Las nuevas las cambié yo.»

#### 10 · El diccionario del barrio
- **Lo pide:** Lara
- **Qué pasa:** Lara quiere enseñar por qué una contraseña «con mayúscula y número» puede no valer nada.
- **Qué tiene que resolver:** Averiguar qué contraseñas de la copia se pueden recuperar con una lista corta de palabras de la tienda.
- **Idea nueva:** No se rompe el resumen: se prueban candidatas y se compara la huella. Si la contraseña está en la lista, cae.
- **Cómo se resolvería:** Construir una lista con palabras del mundo de la tienda (zumos, nombres, años) y lanzarla contra los resúmenes. Los rápidos caen en un segundo; uno lento con contraseña débil cae en un minuto; el lento con contraseña buena no cae.
- **Cómo se comprueba:** El jugador recupera las que se pueden y explica por qué una no.
- **El arreglo:** Resúmenes lentos con sal **y** contraseñas que no estén en ninguna lista. Una cosa sin la otra no basta.
- **Cómo acaba:** Vera: «¿"Naranja2024" está en la lista?» Lara: «La primera.»

#### 11 · La llave bajo el felpudo
- **Lo pide:** Nico
- **Qué pasa:** En una carpeta de copias hay un archivo que parece una llave de acceso remoto. Nico no recuerda haberla dejado ahí.
- **Qué tiene que resolver:** Comprobar si esa llave sirve para entrar en otra máquina y como quién.
- **Idea nueva:** Hay accesos que no usan contraseña sino un archivo-llave. Quien tiene el archivo, entra. Es la copia de las llaves dentro del coche.
- **Cómo se resolvería:** Encontrar la llave con `find`, mirar sus permisos (legible por cualquiera), usarla con `ssh -i` contra el servidor de fotos y ver con qué usuario se entra.
- **Cómo se comprueba:** Sesión abierta en la otra máquina con esa llave.
- **El arreglo:** Llaves con contraseña, permisos solo para su dueño y fuera de las copias.
- **Cómo acaba:** Nico la revoca delante de todos. «Era de la mudanza del servidor. Hace ocho meses.»

#### 12 · La de siempre, ¿otra vez?
- **Lo pide:** Sam
- **Qué pasa:** Sam quiere saber si le han pillado otra vez. En la Temporada 2 su contraseña abría el almacén entero.
- **Qué tiene que resolver:** Probar si alguna de las contraseñas recuperadas sirve en otros servicios.
- **Idea nueva:** Un resultado negativo también es un resultado, y hay que saber escribirlo.
- **Cómo se resolvería:** Probar las credenciales recuperadas en SSH, en el portal y en las carpetas compartidas. **La de Sam no sirve en ningún sitio: ahora usa una distinta en cada uno.** La que sí se repite es la de una cuenta de servicio que nadie cambió.
- **Cómo se comprueba:** El jugador registra qué probó, qué falló y cuál funcionó.
- **El arreglo (añadido al implementar):** Renovar la credencial técnica y usar una distinta por servicio. Se vuelve a probar que la antigua falla y que el servicio sigue conectando.
- **Cómo acaba:** Sam: «¡Ni una! El gestor ese que me enseñó Lara.» Es la escena de orgullo de la temporada.

**Cierre del acto.** Mara, con la servilleta: «Entonces el problema ya no es Sam.» Sam: «Apúntalo. Con fecha.»

### Acto IV · Subir de usuario

#### 13 · Lo que me dejan hacer
- **Lo pide:** Sam
- **Qué pasa:** Para reiniciar la cola de etiquetas sin llamar a Nico, a la cuenta del almacén se le dio permiso para lanzar un guion como administrador.
- **Qué tiene que resolver:** Usar ese permiso para leer un archivo que solo ve gerencia.
- **Idea nueva:** Permisos delegados. Se le da a alguien la llave de una puerta, y resulta que esa llave abre el pasillo entero.
- **Cómo se resolvería:** `sudo -l` para ver qué puede lanzar. El guion acepta el nombre de un archivo como parámetro y lo muestra: se le pasa el de gerencia.
- **Cómo se comprueba:** Lectura del archivo protegido, a través del guion delegado.
- **El arreglo:** El guion no acepta parámetros: solo reinicia la cola. Sam sigue pudiendo reiniciarla.
- **Cómo acaba:** Sam: «Yo solo quería no despertar a Nico.»

#### 14 · La tarea de las cuatro
- **Lo pide:** Mara
- **Qué pasa:** La copia nocturna volvió a funcionar en la Temporada 2. Ahora corre a las cuatro, como administrador.
- **Qué tiene que resolver:** Encontrar algo que la tarea ejecuta y que una cuenta normal puede modificar, y demostrar la consecuencia.
- **Idea nueva:** Si un programa que corre con muchos permisos lee algo que tú puedes escribir, tus palabras se ejecutan con sus permisos.
- **Cómo se resolvería:** Leer `/etc/cron.d`, abrir el guion de la copia, ver que carga un archivo de ajustes con permisos de escritura para el grupo. Añadir una línea inocua que deje una marca, y adelantar el reloj del escenario.
- **Cómo se comprueba:** La marca aparece creada por el administrador.
- **El arreglo:** El archivo de ajustes solo lo escribe su dueño. La copia sigue haciéndose.
- **Cómo acaba:** Mara: «¿Y eso lo puede hacer cualquiera del almacén?» Lara: «Podía.»

#### 15 · El ayudante con permisos de otro
- **Lo pide:** Nico
- **Qué pasa:** Nico hizo un programa pequeño para que cualquiera pudiera ver cuánto papel le queda a la impresora. Para que funcionara, lo dejó ejecutándose siempre como administrador.
- **Qué tiene que resolver:** Aprovechar ese programa para hacer algo más que mirar el papel.
- **Idea nueva:** Hay programas que se ejecutan con los permisos de su dueño, no de quien los lanza. Son útiles y peligrosos.
- **Cómo se resolvería:** Buscar programas con esa marca (`find … -perm`), ver que el ayudante acepta una opción para elegir qué archivo de estado leer, y pedirle otro.
- **Cómo se comprueba:** Lectura de un archivo de administrador a través del ayudante.
- **El arreglo:** El ayudante lee solo su archivo. Se sigue viendo el papel.
- **Cómo acaba:** Nico: «Lo hice en diez minutos. Hace dos años. No me mires así.»

#### 16 · ¿Qué programa es «copiar»?
- **Lo pide:** Lara
- **Qué pasa:** El guion del nivel 13, ya corregido, llama a una orden por su nombre corto.
- **Qué tiene que resolver:** Conseguir que el guion, que corre como administrador, ejecute un programa del jugador en lugar del que cree.
- **Idea nueva:** Cuando escribes una orden, el sistema la busca en una lista de carpetas, por orden. Quien controla la lista decide qué programa se encuentra primero.
- **Cómo se resolvería:** Ver con `echo $PATH` el orden de búsqueda, crear en `/tmp` un programa con el mismo nombre que deje una marca, poner `/tmp` delante en la lista y lanzar el guion.
- **Cómo se comprueba:** La marca aparece creada por el administrador.
- **El arreglo:** Rutas completas dentro de los guiones y una lista de búsqueda fija al delegar.
- **Cómo acaba:** Lara: «Cuatro maneras distintas de lo mismo: algo con muchos permisos que se fía de algo que puedes tocar.»

#### 17 · Otro encargo, el mismo oficio
- **Lo pide:** Vera
- **Qué pasa:** El servidor de fotos también tiene sus tareas y sus ayudantes. Vera quiere saber si ahí pasa lo mismo.
- **Qué tiene que resolver:** Partiendo de la cuenta del nivel 11, conseguir leer la carpeta de administración del servidor de fotos. **Sin que nadie diga cuál de las cuatro técnicas toca.**
- **Idea nueva:** Ninguna. Reconocer el patrón en otra máquina.
- **Cómo se resolvería:** Revisar por orden lo aprendido: permisos delegados, tareas, ayudantes, lista de búsqueda. Por partida (`num % 4`) queda abierta una de las cuatro vías (`sudo`, `cron`, `suid` o `path`) mientras las otras tres están cerradas.
- **Cómo se comprueba:** Por efecto. Cambia por partida cuál de las vías está abierta.
- **El arreglo (añadido al implementar):** Cerrar las entradas modificables de tareas y ayudantes, con rutas y argumentos fijos, y volver a probar que el abuso queda bloqueado mientras la cola y las copias siguen funcionando.
- **Cómo acaba:** Vera: «¿Y cómo sabías por dónde?» El aprendiz no lo sabía: lo miró todo en orden.

**Cierre del acto.** Lara pega en la pared, bajo la norma de Mara, una hoja con cuatro líneas: qué puedo lanzar, qué corre solo, qué corre como otro, dónde busca.

### Acto V · Cerrar bien

#### 18 · La propuesta de Dani
- **Lo pide:** Mara
- **Qué pasa:** Mara ha decidido dejar a Dani aplicar lo que propuso. Quiere que el aprendiz lo compruebe después, sin fiarse de nadie.
- **Qué tiene que resolver:** Verificar que el acceso del lector está cerrado y la impresora actualizada, y medir qué puede hacer la cuenta de mantenimiento que Dani ha pedido.
- **Idea nueva:** Comprobar el trabajo de otro con el mismo método, caiga bien o mal.
- **Cómo se resolvería:** Repetir el escaneo completo de la Temporada 2 (el puerto alto ya no está); probar la contraseña de fábrica de la impresora (ya no entra); imprimir una etiqueta (funciona). Después, entrar con la cuenta de mantenimiento y hacer `sudo -l`: puede hacerlo todo.
- **Cómo se comprueba:** Tres ataques fallan, un uso legítimo funciona, y el jugador identifica el exceso de la cuenta.
- **El arreglo:** Una cuenta que solo reinicie los dos servicios que Dani mantiene.
- **Qué deja:** Las cuatro comprobaciones (tres ataques que fallan y una etiqueta que se imprime) quedan guardadas como **la hoja de comprobaciones de Nico**: lo que se relanza antes de dar por bueno cualquier cambio. Es la misma pareja de pruebas de T1-15, ahora como costumbre de la tienda, y es de donde sale la doble comprobación de la Temporada 6.
- **Cómo acaba:** Dani: «Es más cómodo con todo.» Mara: «Para ti.» Dani se ríe y acepta. Nadie sabe si le molesta. Nico pega la hoja junto al mapa: «Así no dependemos de que me acuerde.»

#### 19 · El recambio de Arturo
- **Lo pide:** Mara
- **Qué pasa:** El lunes el ordenador del obrador no arranca el portal. Arturo, que «pasaba por allí», dice que está para tirar y que tiene uno nuevo «con mantenimiento incluido».
- **Qué tiene que resolver:** Averiguar por qué no arranca, antes de gastar nada.
- **Idea nueva:** Diagnosticar antes de sustituir. Un síntoma grande puede tener una causa pequeña.
- **Cómo se resolvería:** Mirar el registro del portal (no puede escribir), ver el espacio en disco (lleno), buscar qué lo llena: el registro del lector de Sam, cuatrocientas líneas por minuto desde hace semanas. Comprimirlo y arrancar.
- **Cómo se comprueba:** El portal responde y entra un pedido de prueba.
- **Cómo acaba:** Arturo: «Bueno, pero acabará fallando.» Mara: «Como todo. Cuando falle, te llamo.» No le llamará.

#### 20 · La otra puerta
- **Lo pide:** Mara
- **Qué pasa:** Antes de dar por cerrada la revisión, Mara quiere la respuesta a la pregunta de Nico, entera y sin ayuda: desde fuera, con una cuenta de bar, ¿hasta dónde se llega?
- **Qué tiene que resolver:** Encadenar la temporada: desde el portal, llegar al ordenador del obrador, subir de usuario y averiguar con qué más está conectado ese ordenador.
- **Idea nueva:** Ninguna. Es el examen de la temporada.
- **Cómo se resolvería:** Queda una vía de cada acto sin cerrar del todo, distinta por partida. Con ellas se llega a administrador del obrador. Ahí aparece algo nuevo: una segunda conexión de red hacia `10.10.2.0/24`, que no está en el mapa de la pared.
- **Cómo se comprueba:** Por efecto: el jugador lee, como administrador, el archivo que describe esa segunda red.
- **El arreglo (añadido al implementar):** Limitar destinos y plantillas, renovar la cuenta técnica y cerrar las cuatro vías de privilegios. Se comprueba que la cadena completa queda bloqueada sin romper la vista legítima del bar.
- **Cómo acaba:** Nico: «Eso es el cable que puso la gestoría. Para la contabilidad.» Mara: «¿El ordenador de las etiquetas está conectado al de las facturas?» Silencio. Es la Temporada 5.

## Curiosidades (6)

- Un comentario de Dani en la configuración del servicio de etiquetas, de hace un año.
- La plantilla de etiqueta de cumpleaños de Sam, todavía en la cola.
- El historial de órdenes de la cuenta de servicio, con una búsqueda de «cómo salir de vim».
- Un aviso del catálogo sobre la cafetera con wifi.
- El primer pedido de Tere, guardado en una copia con una nota de Mara.
- Una tarjeta de Arturo escaneada en la carpeta del escáner, con un teléfono tachado.

## Qué deja para después

- La segunda red y el cable de la gestoría: Temporada 5.
- Arturo sabe cosas que no debería saber. Nadie ha preguntado todavía cómo.
- Dani ha cumplido. La duda sigue.

**Presentación construida:** encargos en voz de cada persona y cierres por observación, sin el permiso repetido en cada caso; el alcance se presenta al entrar y al cambiar de copia. Portal reconstruido con etiquetas permitidas y terminal lado a lado en escritorio, con selector en móvil. La línea de terminal se adapta a nombres largos sin ocultar la entrada. La técnica SUID sigue siendo un ejecutable del modelo, no un script SUID de Linux.
