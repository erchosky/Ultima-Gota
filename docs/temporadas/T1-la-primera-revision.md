# Temporada 1 · La primera revisión

> **Documento de autor.** Contiene las soluciones. No se muestra al jugador ni se sirve desde el juego.

**Estado: hecha y jugable.** 20 expedientes en cuatro actos. Días 1 a 6 de la historia.

## De qué va

Alba, una clienta, avisa de que al mirar su pedido ha visto datos de otra persona. Mara, la dueña, pide una revisión. El jugador llega ese día como aprendiz y trabaja con Lara.

No se empieza por el fallo de Alba. Se empieza por lo más pequeño que puede ir mal en una web, una ficha de producto equivocada, y se sube escalón a escalón hasta poder reproducir la queja con garantías. **La temporada enseña a mirar una web por dentro con el navegador que el jugador ya tiene.**

## Qué sabe el jugador al entrar y al salir

- **Al entrar:** nada. Puede no saber qué es una dirección web.
- **Al salir:** leer una dirección y sus parámetros, usar las herramientas del navegador (Red, Inspector, Almacenamiento), leer una respuesta JSON, entender sesiones y cookies, comprobar si un servidor valida lo que debe y distinguir texto de código en una página. Y, sobre todo, **separar lo que ha probado de lo que supone**.

## Cómo se juega

El jugador entra por defecto en el mostrador ilustrado (`/`), donde conversa con el equipo y abre la investigación; también puede ir directo a un expediente (`/expediente/N`). Al investigar, abre la tienda del laboratorio en otra pestaña (`http://127.0.0.1:4311`) y trabaja sobre su copia aislada.

El arranque (**Acto I, expedientes 01–05**) se presenta unificado como **Caso 1 · El lío de la pera** (`ActOneUnified.tsx`), con hilo visual de cinco hallazgos, escenas ilustradas (`mostrador-inicio.webp` y `alba-mostrador.webp`), comparación directa de la ficha equivocada frente a `Pera del huerto`, recordatorio paralelo de la duda de Alba en el mostrador sin atribuciones falsas, detección automática en la tienda (`/api/chapters/:n/observation` y `autoDetect` en `[1, 7, 9, 11, 12, 15]`) y notas personales opcionales y plegadas. En toda la temporada desaparecen las predicciones obligatorias: en cuanto se demuestra la prueba (y el repaso/corrección cuando aplican), el equipo reacciona primero (`closingMessage`) antes de la pregunta de comprensión final; las 80 pistas llevan voz de personaje (`{ who, text }`) con retrato y dentro de la copia de práctica `StoreCoach` enseña cada herramienta justo cuando hace falta.

**Cómo se comprueba.** Un verificador mira las peticiones reales que el jugador hizo en su copia: qué cuenta pidió qué y qué respondió el servidor. Escribir la respuesta correcta sin haber hecho las peticiones no sirve. Los arreglos se repiten en un navegador aparte y limpio.

**Ayudas.** Cuatro pistas por expediente (concepto, dónde mirar, qué probar, guía completa) y un panel de Lara con los pasos. La cuarta se abre con una petición explícita después de la tercera, sin otra confirmación.

**Repasos.** Los expedientes 5, 10, 15 y 20 cierran cada acto con una aplicación independiente: el jugador repite la idea con un control nuevo y sin la secuencia de Lara.

## Curva de dificultad

| Acto | El jugador pasa de… | …a |
|---|---|---|
| I | No saber qué es una dirección | Entregar una prueba que otro puede repetir |
| II | Mirar páginas públicas | Entender quién es para la tienda y ver un pedido ajeno |
| III | Leer peticiones | Modificarlas y comprobar qué acepta el servidor |
| IV | Enviar datos | Ver qué hace la página con ellos, hasta ejecutar código en un marco aislado |

## Progresión misión a misión

Escalones y estilos explicados en [TEMPORADAS.md](../TEMPORADAS.md) y [DISENO-DE-EJERCICIOS.md](../DISENO-DE-EJERCICIOS.md).

| # | Misión | Escalón | Estilo | Lo que se aprende, con su nombre |
|---|---|---|---|---|
| 01 | La ficha equivocada | 1 | Sala guiada | Parámetros en la dirección |
| 02 | El precio fantasma | 1 | Sala guiada | Peticiones y pestaña Red |
| 03 | Lo que llegó de verdad | 1 | Sala guiada | Respuestas JSON |
| 04 | Una página, dos capas | 1 | Sala guiada | Inspector: pantalla frente a dato guardado |
| 05 | La primera prueba útil | 2 | Repaso | Evidencia reproducible y regresión |
| 06 | La promoción retirada | 2 | Hallazgo de tienda | Información expuesta en archivos públicos |
| 07 | Una cuenta que seguía viva | 2 | Hallazgo de tienda | Credenciales de prueba olvidadas |
| 08 | Cómo recuerda la tienda quién eres | 2 | Sala guiada | Cookies y sesiones |
| 09 | Cerrar la puerta | 2 | Sala guiada | Cierre de sesión |
| 10 | Ese pedido no es mío | 3 | Hallazgo de tienda + repaso | Acceso a objetos ajenos (IDOR) |
| 11 | Repetir sin volver a empezar | 2 | Sala guiada | Reenviar peticiones |
| 12 | El contenido del sobre | 2 | Sala guiada | Cuerpo de una petición |
| 13 | Un permiso que nadie te dio | 3 | Hallazgo de tienda | Asignación masiva |
| 14 | Una respuesta que cuenta demasiado | 3 | Sala guiada | Códigos de estado y errores que filtran |
| 15 | Corregido, pero comprobado | 4 | Repaso | Verificar un arreglo |
| 16 | El botón no es la regla | 2 | Hallazgo de tienda | Validación en cliente y en servidor |
| 17 | ¿Texto o formato? | 2 | Sala guiada | Texto frente a HTML |
| 18 | El camino del mensaje | 3 | Sala guiada | Seguir un dato hasta su destino |
| 19 | Una acción que la página no esperaba | 3 | Sala guiada | XSS reflejado |
| 20 | La reseña que permaneció | 4 | Hallazgo de tienda + repaso | XSS almacenado |

**Sobre el texto.** Los campos «Qué pasa», «Para entenderlo» y «Cómo acaba» de cada misión son el tono al que debe llegar el juego. Parte del texto actual de la Temporada 1 es más seco que esto: al tocarlo, se lleva hacia aquí sin cambiar qué se pide ni cómo se comprueba.

## Los personajes en esta temporada

- **Lara** está muy presente: es la primera vez que el jugador ve cada herramienta. Acompaña en los veinte expedientes, pero solo firma el encargo del 4 y del 8: el problema es siempre de otra persona de la tienda.
- **Sam** abre la temporada con un problema minúsculo y práctico. Da el tono: aquí se resuelven cosas de la tienda.
- **Mara** exige en el expediente 5 una prueba que se pueda repetir. Es la primera vez que pide pruebas; acabará siendo su costumbre.
- **Nico** explica por qué las cosas se hicieron así y prepara los arreglos.
- **Vera** aporta las cuentas de prueba y el punto de vista de soporte.
- **Alba** recibe su respuesta al cerrar el Acto II. No se le cuenta más de lo demostrado.
- **Ivo** solo existe como rastro. Nada le señala.
- **Arturo** aparece en el mostrador al final de cada acto (ver «En el mostrador» en cada cierre). No toca ningún sistema: solo habla. Sirve para que el jugador le coja manía antes de descubrir, en la Temporada 2, lo que dejó instalado.

## Qué deja para después

- La promoción de verano y la cuenta `demo.pera` explican parte del Día 0, pero **no quién**.
- Los hallazgos del Acto IV no se atribuyen al incidente.
- La pregunta abierta es de otro tipo: la web es solo la fachada. ¿Qué hay detrás?

---

## Acto I · Aprender a mirar

> **Escenas entre personajes · hecho en 01–05 (todo el Acto I).** El encargo y el cierre de estos expedientes se muestran en el juego como escenas a varias voces (`narrativeEntry` y `closingMessage` de cada capítulo, una línea por intervención). Las de abajo son la versión larga de autor; en el juego van abreviadas y la apertura incluye los datos del encargo. La bienvenida es una escena aparte de cuatro líneas. Reglas:
> - **Cortas y saltables:** ocho líneas como mucho; se pasan con una tecla y se pueden releer desde el expediente.
> - **El aprendiz no habla.** Le hablan, y contesta jugando.
> - **La apertura deja claro quién necesita qué**, y no dice cómo se resuelve ni nombra la técnica. El nombre llega en el cierre o después.
> - **El cierre ocurre cuando el sistema ya ha comprobado el trabajo.** No sustituye a ninguna comprobación.
> - **Dónde salen:** en el Buzón, como encargo y como cierre del expediente, y en las conversaciones del mostrador ilustrado.

### 01 · La ficha equivocada

- **Lo pide:** Sam
- **Qué pasa:** Primer día. Sam tiene a un cliente esperando al teléfono: le ha pedido la ficha de la Pera del huerto y el enlace que Sam tiene guardado abre la de la Naranja de barrio. Sam no quiere «informática», quiere el enlace bueno antes de que el cliente cuelgue.
- **Qué tiene que resolver el jugador:** Abre la ficha que necesita Sam cambiando solo el identificador de la dirección.
- **Para entenderlo:** La dirección de una web es como la etiqueta de una caja del almacén: el número del final dice qué caja es. Cambias el número y te traen otra.
- **Habilidad nueva:** reconocer y modificar un parámetro `id` en una dirección.
- **Cómo se resuelve:** Abre /producto?id=1, selecciona la barra de direcciones, cambia únicamente 1 por 2 y pulsa Intro. Anota el nombre recibido.
- **Cómo se llama esto fuera:** Parámetros en la dirección (URL). Es la base de todo lo que viene después.
- **Dónde lo verá en su vida:** En cualquier tienda online, al pasar de un producto a otro, cambia un número o un nombre en la barra de direcciones.
- **Cómo acaba:** Sam envía la ficha. «¿Y ya está? ¿Era el numerito?» Lara: «Era el numerito. Quédate con eso, que volverá.» En la lista que Sam le pasa al cliente hay un precio que no coincide con el de la pantalla.

**Escena de apertura** · Mostrador, primera hora. Por la puerta del almacén se oye la radio.

- **Mara** *(sin levantar la vista de una servilleta llena de números)*: Tú empiezas hoy. Soy Mara. El delantal está detrás de la puerta y lo demás te lo cuenta Lara, que yo estoy peleándome con un proveedor.
- **Lara**: Hoy no vas a arreglar nada. El primer día en un taller tampoco te dan el motor: te enseñan dónde está cada llave.
- **Sam** *(asoma con el teléfono apretado contra el pecho)*: ¿Alguien que entienda la web? Tengo a una clienta esperando la ficha de la pera y el enlace que yo guardo me abre la naranja.
- **Mara**: Pues mándale la de la pera.
- **Sam**: Qué buena idea, jefa. No se me había ocurrido.
- **Lara** *(al aprendiz, ya con la libreta abierta)*: Ahí tienes tu primer encargo. Sam no quiere una clase: quiere el enlace bueno antes de que le cuelguen. Mira la dirección despacio. Solo hay una cosa en ella que distinga una fruta de otra.

**Escena de cierre** · Sam ya ha enviado la ficha y vuelve guardándose el teléfono.

- **Sam**: Enviado. Ni se ha enterado de la espera. ¿Y ya está? ¿Era el numerito?
- **Lara**: Era el numerito. Quédate con eso, que volverá.
- **Sam**: Si es como mis cajas. La etiqueta dice cuál es; cambias el número y te traen otra.
- **Lara** *(apuntando)*: Eso lo has dicho tú mejor que yo.
- **Sam** *(mirando su hoja, ya medio fuera)*: Oye, una cosa. Yo aquí tengo la pera a 2,10. Y en esa pantalla pone 2,40.
- **Mara** *(levanta la vista por primera vez)*: ¿Cómo que pone 2,40?

### 02 · El precio fantasma

- **Lo pide:** Vera
- **Qué pasa:** Una clienta le pregunta a Vera por WhatsApp si la pera está a 2,10 € o a 2,40 €: ha visto las dos cosas. Sam defiende su hoja y Nico la web. Vera no quiere contestar «no lo sé», y la clienta escribe otra vez en cinco minutos. Lara acompaña y enseña dónde se abre Red.
- **Qué tiene que resolver el jugador:** Localiza en Red la consulta de una sola ficha y anota su método y su dirección.
- **Para entenderlo:** Cuando abres una página, tu navegador hace pedidos al servidor, igual que un camarero lleva comandas a la cocina. La pestaña Red es mirar por encima del hombro del camarero.
- **Habilidad nueva:** localizar una petición concreta en la pestaña Red del navegador.
- **Cómo se resuelve:** Pulsa Ctrl+Mayús+E (Cmd+Opción+E en macOS), recarga /producto?id=2 y selecciona /api/products?id=2. Copia URL y método de Cabeceras.
- **Cómo se llama esto fuera:** Peticiones HTTP y la pestaña Red de las herramientas del navegador.
- **Dónde lo verá en su vida:** Cualquier web que usa: cada imagen, cada precio y cada botón es una petición que puede ver.
- **Cómo acaba:** Mara: «O sea, que vamos por la mitad». Vera, tecleando: «"Lo estamos comprobando, te digo en un rato". Enviado. Me debéis una».

**Escena de apertura** · Vera entra desde la trastienda leyendo el móvil.

- **Vera**: Mara, la del segundo me pregunta por WhatsApp si la pera está a 2,10 o a 2,40, que ha visto las dos cosas. ¿Qué le pongo?
- **Mara**: Ponle... *(mira a Sam, mira la pantalla)*. No le pongas nada todavía.
- **Sam**: La hoja es la buena. La hice yo el lunes con los precios que me diste.
- **Mara**: Y la web la hizo Nico con los precios que le di. No voy a contestar a una clienta «no lo sé».
- **Vera**: Le digo que se lo miramos ahora mismo. Pero ahora mismo, ¿eh?, que esta escribe otra vez en cinco minutos.
- **Lara** *(al aprendiz)*: Antes de decidir quién tiene razón, hay que saber de dónde saca la pantalla ese precio. En un bar, si el plato llega mal, primero miras qué comanda llevó el camarero a la cocina. Tu navegador también lleva comandas. Vamos a mirarle por encima del hombro.

**Escena de cierre** · El aprendiz tiene anotados el método y la dirección de la consulta.

- **Lara** *(leyendo la nota)*: Método y dirección. Esa es la comanda: qué ha pedido la página y a quién.
- **Mara**: ¿Y con eso ya sé qué contestarle a la clienta?
- **Lara**: Todavía no. Ya sabes qué ha pedido la página. Falta saber qué le han contestado.
- **Mara**: O sea, que vamos por la mitad.
- **Vera** *(tecleando)*: «Lo estamos comprobando, te digo en un rato». Enviado. Me debéis una.

### 03 · Lo que llegó de verdad

- **Lo pide:** Nico
- **Qué pasa:** Nico está convencido de que el servidor guarda el precio bien. Sam, de que la hoja es la buena. Lara propone dejar de opinar y mirar las tres cosas: la hoja, lo que contesta el servidor y lo que pinta la pantalla.
- **Qué tiene que resolver el jugador:** Compara el precio de la hoja, la respuesta del servidor y la pantalla. Conserva la fuente de cada dato.
- **Para entenderlo:** La respuesta del servidor es el albarán; la página es el escaparate. Si el escaparate dice otra cosa, el albarán manda.
- **Habilidad nueva:** localizar un campo concreto dentro de una respuesta JSON.
- **Cómo se resuelve:** Recarga producto 2, abre su respuesta y anota id=2, Pera del huerto y 210 céntimos. Compáralos con 2,40 € visibles y 2,10 € de la hoja.
- **Cómo se llama esto fuera:** Respuestas en formato JSON: datos con nombre y valor.
- **Dónde lo verá en su vida:** Las aplicaciones del móvil reciben los datos así. Muchas veces la respuesta trae más información de la que la pantalla enseña.
- **Cómo acaba:** El servidor dice 210 céntimos, igual que la hoja. Sam: «¿Ves?» Nico: «¿Ves?» Tenían razón los dos: el fallo está en cómo lo pinta la página.

**Escena de apertura** · Nico llega con el casco de la bici todavía en la mano.

- **Nico**: Me ha escrito Mara tres veces, así que supongo que he roto algo. Antes de nada: el precio en el servidor está bien. Lo metí yo.
- **Sam**: Y mi hoja también está bien. La metí yo.
- **Nico**: Pues uno de los dos lo metió mal, y yo dormí seis horas esa noche, que para mí es muchísimo.
- **Lara**: Lo apunto como dicho, no como probado. Las dos cosas.
- **Sam**: ¿La mía también?
- **Lara**: La tuya también. *(al aprendiz)* Tenemos tres sitios donde vive ese precio: la hoja de Sam, lo que contesta el servidor y lo que pinta la pantalla. No hace falta opinar. Hace falta mirarlos los tres y apuntar de dónde sale cada número.

**Escena de cierre** · Los tres datos están en la libreta, cada uno con su fuente.

- **Lara**: Léelo en voz alta. Hoja de Sam: 2,10. Respuesta del servidor: 210 céntimos. Pantalla: 2,40.
- **Sam**: ¿Ves?
- **Nico**: ¿Ves?
- **Mara**: Veo que tenéis razón los dos y que mi web sigue diciendo otra cosa.
- **Sam**: Es como el albarán y el escaparate. Si el cartel dice una cosa y el albarán otra, manda el albarán.
- **Nico** *(más bajo)*: Entonces el fallo está en cómo lo pinta la página. Que también la hice yo. Vale.
- **Vera**: ¿Le digo ya 2,10 a la clienta?
- **Mara**: Dile 2,10. Y que perdone el lío.

### 04 · Una página, dos capas

- **Lo pide:** Lara
- **Qué pasa:** Sam, con la mejor intención, propone «arreglarlo ya»: cambiar el precio en la pantalla y listo. Lara le deja hacerlo, delante de todos, para que vean qué pasa al recargar.
- **Qué tiene que resolver el jugador:** Edita el nombre con el inspector, recarga y contrasta el resultado con una respuesta nueva.
- **Para entenderlo:** Editar una página con el inspector es escribir con rotulador en el cristal del escaparate: lo ves tú, desde tu lado, y se borra al limpiar. Lo que hay dentro de la tienda no ha cambiado.
- **Habilidad nueva:** localizar un elemento de la página con el inspector de elementos.
- **Cómo se resuelve:** Cambia el texto del nombre a Pera de prueba en el inspector. Recarga: el nombre original vuelve y la respuesta conserva id=2. Localiza el enlace de campaña en la ficha.
- **Cómo se llama esto fuera:** El DOM y el inspector de elementos: lo que hay en tu pantalla frente a lo que hay guardado.
- **Dónde lo verá en su vida:** Las capturas de pantalla «con el saldo cambiado» o «con el mensaje editado» se hacen así. Por eso una captura no demuestra nada.
- **Cómo acaba:** Sam recarga y el precio vuelve. «Pues vaya arreglo.» Lara: «Por eso se arregla donde está el fallo.» En la ficha hay un enlace a una promoción de verano que ya no debería estar.

**Escena de apertura** · Todos siguen alrededor del ordenador del mostrador.

- **Sam**: Pues ya está: se cambia el 2,40 por 2,10 ahí, en la pantalla, y a otra cosa. Que tengo el reparto a medio cargar.
- **Nico**: Sam, eso no funciona as...
- **Lara** *(le para con la mano, sin dejar de mirar a Sam)*: Déjale. Es una buena idea para probar.
- **Mara**: ¿Se puede cambiar así, sin más?
- **Lara**: Se puede. La pregunta es para quién cambia y cuánto dura. *(al aprendiz)* Enséñales cómo se toca lo que hay en pantalla. Cambia el nombre de la pera, que se vea bien. Luego recargamos todos juntos y miramos qué queda.

**Escena de cierre** · La página se ha recargado y el nombre original ha vuelto.

- **Sam**: Ha vuelto la pera de antes. Pues vaya arreglo.
- **Lara**: Lo que has hecho es escribir con rotulador en el cristal del escaparate. Lo ves tú, desde tu lado, y se va al limpiar. Dentro de la tienda no ha cambiado nada.
- **Mara**: Entonces, si un cliente me enseña una captura con otro precio...
- **Lara**: Te enseña su cristal. Por eso se arregla donde está el fallo, no donde se ve.
- **Nico**: Que es mi parte. Lo miro esta noche. *(se inclina hacia la pantalla)* Un momento. ¿Qué hace ahí ese enlace de la promoción de verano?
- **Mara**: Esa promoción se acabó hace meses.
- **Nico**: Se acabó en el cartel.

### 05 · La primera prueba útil

- **Lo pide:** Mara
- **Qué pasa:** Nico tiene el arreglo preparado. Mara no lo aprueba todavía: «Yo no entiendo de esto. Quiero un papel que diga qué fallaba, que lo pueda comprobar otra persona, y que no me habéis roto otra cosa al arreglarlo.»
- **Qué tiene que resolver el jugador:** Prepara una prueba reproducible del precio y comprueba que la corrección conserva otro producto.
- **Para entenderlo:** Es la hoja de reclamaciones bien rellenada: qué esperaba, qué pasó, cómo repetirlo. Sin eso, es tu palabra contra la de la máquina.
- **Habilidad nueva:** registrar una evidencia reproducible separando esperado y observado.
- **Cómo se resuelve:** Registra producto 2, esperado 210, recibido 210 y visible 240 céntimos; repite la carga. Prueba el renderizado corregido y verifica también producto 1. Concluye fallo de presentación.
- **Cómo se llama esto fuera:** Evidencia reproducible y prueba de regresión (que el arreglo no rompa lo que funcionaba).
- **Dónde lo verá en su vida:** Al reclamar un cobro al banco, al avisar de un fallo en una app del trabajo, al devolver un producto: quien lleva los pasos para repetirlo, gana.
- **Cómo acaba:** Mara aprueba el cambio. Es la primera vez que pide una prueba; acabará siendo su costumbre. En el juego: Nico pregunta «¿Lo vas a pedir así siempre?» y Mara, guardando el informe junto a la servilleta, contesta «Siempre».

**Cierre del acto.** Sam: «Ya puedo enviar la ficha correcta y explicar por qué el precio de pantalla no coincidía con la hoja. Conservemos las tres fuentes y el informe de la corrección.»

- *Qué se sabe:* La respuesta y la hoja coincidían; la presentación mostraba otra cifra. La comparación ha conservado también una ficha que ya funcionaba.
- *Qué no:* Esta prueba no identifica quién causó la diferencia ni demuestra un ataque.
- *Siguiente pregunta:* ¿Qué dejó publicada la campaña antigua que sigue enlazada desde la tienda?
- *En el mostrador:* Arturo, el comercial de ServiBarrio Digital que le vendió a Mara la impresora de etiquetas, se ha enterado de la queja. Ofrece «una auditoría completa en una tarde» si le pasan la lista de clientes con correos y teléfonos. Lara le pregunta para qué necesita los teléfonos. No sabe contestar. Mara le dice que ya lo está mirando alguien.


## Acto II · Lo que la promoción dejó atrás

### 06 · La promoción retirada

- **Lo pide:** Mara
- **Qué pasa:** Una clienta le enseña a Mara en el móvil «Verano sin colas» y le pide el descuento. La promoción se retiró hace meses, pero la página sigue ahí y sigue cargando un archivo de aquella campaña. Mara presenta a Ivo en una frase (colaboró en la campaña y ya no está; eso no dice nada de él) y da permiso para revisarla.
- **Qué tiene que resolver el jugador:** Busca en el recurso de la campaña el dato de la cuenta ficticia autorizada y conserva su procedencia.
- **Para entenderlo:** Es un cartel de rebajas que nadie quitó del escaparate, con el papel de las instrucciones para el personal pegado por detrás.
- **Habilidad nueva:** buscar una palabra en un recurso JavaScript que la propia página ha cargado.
- **Cómo se resuelve:** Abre /campanas/verano-sin-colas y su /assets/verano-demo.js desde Red. Busca demo y registra las credenciales de laboratorio junto a la URL, ocultando la contraseña en el cuaderno.
- **Cómo se llama esto fuera:** Información expuesta en archivos públicos (aquí, un JavaScript con credenciales de prueba).
- **Dónde lo verá en su vida:** Webs con páginas viejas que nadie borró, archivos de prueba olvidados, comentarios en el código. Lo que el navegador descarga, lo puede leer cualquiera.
- **Cómo acaba:** Nico retira la credencial del archivo esa misma tarde. En el archivo había un usuario y una contraseña de pruebas: `demo.pera`. Vera: «Esa cuenta la usábamos para enseñar la tienda. ¿Sigue funcionando?»

### 07 · Una cuenta que seguía viva

- **Lo pide:** Vera
- **Qué pasa:** Vera necesita saberlo ya: si esa cuenta de pruebas funciona todavía, cualquiera que haya visto ese archivo puede entrar en la tienda.
- **Qué tiene que resolver el jugador:** Inicia sesión con la cuenta autorizada y comprueba en la respuesta qué identidad reconoce la tienda.
- **Para entenderlo:** Es la llave de la obra que se quedó colgada en la entrada cuando acabaron los albañiles.
- **Habilidad nueva:** iniciar sesión y reconocer la identidad con la que se trabaja.
- **Cómo se resuelve:** Inicia sesión con demo.pera y la clave de su objeto recuperado del 06. Consulta /api/me y registra userId y nombre devueltos. No cambies de cuenta durante la comprobación.
- **Cómo se llama esto fuera:** Cuentas de prueba y credenciales olvidadas. Identidad reconocida por el servidor.
- **Dónde lo verá en su vida:** Usuarios «prueba», «demo» o «admin» que se crean para montar algo y nadie da de baja.
- **Cómo acaba:** Funciona. Vera se queda callada. Lara: «Que se pueda entrar no dice que alguien entrara. Vamos por partes.»

### 08 · Cómo recuerda la tienda quién eres

- **Lo pide:** Lara
- **Qué pasa:** Sam pregunta algo muy sensato: «Si yo no vuelvo a escribir la contraseña en cada página, ¿cómo sabe la tienda que sigo siendo yo?»
- **Qué tiene que resolver el jugador:** Compara el acceso antes y después de entrar y localiza la cookie de sesión y su atributo HttpOnly.
- **Para entenderlo:** Es la pulsera del todo incluido: la enseñas en cada barra y te sirven. Quien lleve tu pulsera, bebe a tu cuenta.
- **Habilidad nueva:** localizar la cookie o mecanismo de sesión que usa esta implementación.
- **Cómo se resuelve:** En una sesión limpia comprueba ausencia de ug_store, entra con demo.pera y consulta /api/me. Localiza ug_store en Almacenamiento y su envío en Red; anota HttpOnly y la identidad, no el valor.
- **Cómo se llama esto fuera:** Cookies y sesiones. El atributo HttpOnly.
- **Dónde lo verá en su vida:** El «mantener sesión iniciada» de cualquier web. Por eso no se deja la sesión abierta en un ordenador que no es tuyo.
- **Cómo acaba:** Sam: «O sea, que la contraseña es para que te den la pulsera.» Lara: «Exacto. Y ahora, ¿qué pasa cuando te la quitas?»

### 09 · Cerrar la puerta

- **Lo pide:** Vera
- **Qué pasa:** El ordenador de soporte lo usan Vera por la mañana y Sam por la tarde. Vera siempre pulsa «Cerrar sesión» al irse. Quiere saber si eso sirve de algo o es un botón de adorno.
- **Qué tiene que resolver el jugador:** Consulta el perfil, cierra la sesión y vuelve a consultarlo para comprobar qué acceso permanece.
- **Para entenderlo:** Cerrar sesión es devolver la pulsera en recepción. Si recepción no la anula, cualquiera que la encuentre sigue entrando.
- **Habilidad nueva:** comparar el acceso a un mismo recurso antes y después de cerrar sesión.
- **Cómo se resuelve:** Con demo.pera consulta /api/me, pulsa Cerrar sesión y vuelve a Mi cuenta. Registra perfil permitido antes y respuesta denegada en la consulta nueva posterior.
- **Cómo se llama esto fuera:** Cierre de sesión y revocación en el servidor.
- **Dónde lo verá en su vida:** Ordenadores de bibliotecas, locutorios y trabajos compartidos. Cerrar la pestaña no es cerrar la sesión.
- **Cómo acaba:** El cierre funciona como debe: la consulta posterior se rechaza. Vera, aliviada: «Por lo menos eso lo hacemos bien.» **Un resultado bueno también es un resultado.**

### 10 · Ese pedido no es mío

- **Lo pide:** Alba
- **Qué pasa:** Con todo lo aprendido, ya se puede mirar la queja con la que empezó todo. Alba ha dado permiso para usar su cuenta de pruebas. Dijo: «Entré a ver mi pedido y me salió el de un tal Bruno.»
- **Qué tiene que resolver el jugador:** Compara el pedido propio y el ajeno con la misma cuenta, y contrasta después la cuenta del propietario.
- **Para entenderlo:** Es ir a correos con tu resguardo, cambiarle un número a boli, y que te entreguen el paquete del vecino sin mirar el DNI.
- **Habilidad nueva:** comprobar autorización por objeto entre dos cuentas.
- **Cómo se resuelve:** Entra como Alba, comprueba /api/me, abre /pedido?id=203 y cambia a 204. Conserva la respuesta con ownerId de Bruno y repite 204 como Bruno en otra sesión autorizada.
- **Cómo se llama esto fuera:** Control de acceso roto por objeto (en inglés, IDOR). Es de los fallos más comunes que existen.
- **Dónde lo verá en su vida:** Facturas, pedidos, billetes, historiales: cualquier dirección que termina en un número que identifica algo tuyo.
- **Cómo acaba:** Mara llama a Alba. No le cuenta más de lo que se ha demostrado: su cuenta podía ver un pedido ajeno, ya hay un arreglo y el suyo sigue funcionando. Alba: «Gracias por decírmelo claro.»

**Cierre del acto.** Mara: «Podemos explicar a Alba que su cuenta podía recibir otro pedido y que hemos comprobado una propuesta que lo impide sin bloquear el suyo. Esa es una respuesta útil; no añadiremos accesos históricos que todavía no hemos demostrado.»

- *Qué se sabe:* La credencial expuesta concedía acceso y se reprodujo una consulta de pedido ajeno con una cuenta reconocida. La comparación se ha repetido desde la otra cuenta.
- *Qué no:* Todavía no sabemos qué consultas ocurrieron durante el incidente ni si hubo cambios de permisos.
- *Siguiente pregunta:* ¿Qué podía decidir una cuenta al modificar una petición y qué controles debía aplicar el servidor?
- *En el mostrador:* Arturo ha vuelto «a ver cómo iba lo suyo». Dice en voz alta, delante de dos clientas, que esto «huele a Ivo, que se fue de malas maneras». Lara le pide una prueba y no tiene ninguna. Mara apunta en el parte que, de momento, nada de lo comprobado señala a una persona.


## Acto III · Lo que el servidor acepta

### 11 · Repetir sin volver a empezar

- **Lo pide:** Nico
- **Qué pasa:** Nico va a tener que comparar muchas consultas esta semana y está harto de recorrer la tienda entera para cada una. Quiere repetir una petición tal cual, sin tocar nada.
- **Qué tiene que resolver el jugador:** Repite una consulta con la misma cuenta y elige dos peticiones distintas para comparar sus respuestas.
- **Para entenderlo:** Es el botón de «rellamar» del teléfono: no vuelves a marcar, repites la misma llamada.
- **Habilidad nueva:** reenviar una petición real sin cambios desde la mesa del navegador.
- **Cómo se resuelve:** Entra como Alba, abre Mesa de peticiones, selecciona GET /api/orders?id=204 y envía. Reenvía la última sin cambios; conserva método y dirección, misma sesión y dos X-Lab-Request distintos. Comprueba también las filas XHR en Red.
- **Cómo se llama esto fuera:** Reenvío de peticiones. Es lo que hacen las herramientas profesionales de pruebas web.
- **Dónde lo verá en su vida:** El «volver a enviar formulario» del navegador hace esto mismo, y por eso a veces un pago se cobra dos veces.
- **Cómo acaba:** Nico: «Esto me ahorra media mañana.» Lara: «Y si puedes repetirla igual, puedes repetirla cambiando una cosa.»

### 12 · El contenido del sobre

- **Lo pide:** Nico
- **Qué pasa:** Antes de probar nada indebido, Lara quiere ver un cambio legítimo por dentro: qué viaja exactamente cuando un cliente cambia sus avisos de «semanales» a «diarios».
- **Qué tiene que resolver el jugador:** Cambia solo una preferencia permitida y consulta después el perfil para comprobar que se ha guardado.
- **Para entenderlo:** Una petición que cambia algo es un sobre: por fuera, la dirección; por dentro, la carta. Hasta ahora solo habíamos mirado el sobre.
- **Habilidad nueva:** modificar un campo permitido en el cuerpo JSON de una petición.
- **Cómo se resuelve:** Envía notificationPreference con valor daily en PATCH /api/profile y consulta GET /api/me. Compara el valor persistido con el enviado.
- **Cómo se llama esto fuera:** Cuerpo de una petición (JSON) y métodos que modifican datos.
- **Dónde lo verá en su vida:** Cada vez que guarda sus datos en un perfil, su navegador envía un sobre así, con más campos de los que el formulario enseña.
- **Cómo acaba:** El cambio se guarda y se puede leer después. Lara: «Eso es lo normal. Ahora ya sabes qué cara tiene lo normal.»

### 13 · Un permiso que nadie te dio

- **Lo pide:** Mara
- **Qué pasa:** En soporte solo entran Vera y Mara. En el registro de aquel día hay una línea a las 08:54: una cuenta de cliente pasa a tener acceso de soporte. Ninguna de las dos se lo dio. Mara quiere saber si un cliente podía dárselo solo.
- **Qué tiene que resolver el jugador:** Compara el acceso a soporte antes y después de cambiar un campo interno en la copia de práctica.
- **Para entenderlo:** Es rellenar la solicitud de un carné y añadir a mano una casilla que pone «socio de honor: sí». Si en ventanilla copian todo lo que pone el papel, ya eres socio de honor.
- **Habilidad nueva:** comprobar si el servidor acepta un campo interno que el cliente no debe controlar.
- **Cómo se resuelve:** En la copia vulnerable, registra soporte denegado a demo.pera. Añade supportAccess:true a PATCH /api/profile y vuelve a /api/support/summary. Comprueba permiso persistido y acceso real.
- **Cómo se llama esto fuera:** Asignación masiva (mass assignment): el servidor acepta campos que el cliente no debería poder enviar.
- **Dónde lo verá en su vida:** Perfiles donde se puede cambiar «rol», «verificado» o «saldo» añadiendo un campo que el formulario no enseña.
- **Cómo acaba:** Se puede. Lara, despacio: «Esto prueba que era posible. El registro prueba que ocurrió. Son dos papeles distintos, y no se grapan». Mara: «Yo lo que quiero saber es quién». Lara: «Eso, hoy, no lo sabemos».

### 14 · Una respuesta que cuenta demasiado

- **Lo pide:** Vera
- **Qué pasa:** A Vera le llegan clientes con capturas de errores distintos, «un 403», «un 404», y no sabe qué contestar. Uno de esos errores, además, enseña algo que no debería.
- **Qué tiene que resolver el jugador:** Compara los códigos y el contenido de las respuestas. Distingue falta de sesión, permiso, formato y recurso.
- **Para entenderlo:** Son las respuestas de una ventanilla: «no sé quién es usted», «sé quién es pero no puede», «eso no existe», «ha rellenado mal el impreso». Y luego está el funcionario que, al decir que no, te cuenta de más.
- **Habilidad nueva:** interpretar una tabla pequeña de estados HTTP y distinguir un error útil de una filtración interna.
- **Cómo se resuelve:** Ejecuta seis casos reales desde la mesa: Vera/soporte200; sin sesión401; demo/soporte403; integración con reference:7 produce400; producto 999 produce404; legado devuelve 200 y allowed:false. El400 revela mercurio/catalog. Hay seis respuestas y cinco códigos diferentes.
- **Cómo se llama esto fuera:** Códigos de estado HTTP y errores que filtran información interna.
- **Dónde lo verá en su vida:** El «error 404» de cualquier web, y las páginas de error que enseñan rutas, nombres de programas o trozos de código.
- **Cómo acaba:** Vera se hace una chuleta con los cinco códigos y la pega en el monitor. El error que hablaba de más mencionaba a Mercurio; Nico lo limpia.

### 15 · Corregido, pero comprobado

- **Lo pide:** Nico
- **Qué pasa:** Nico ha preparado los arreglos del pedido ajeno y del permiso de soporte. Está contento. Lara le pide que no los dé por buenos todavía: «Cada arreglo, con dos pruebas. Una que demuestre que lo malo ya no pasa, y otra que demuestre que lo bueno sigue pasando.»
- **Qué tiene que resolver el jugador:** Reproduce los fallos y compara la propuesta: el uso legítimo debe funcionar y el acceso indebido debe rechazarse.
- **Para entenderlo:** Cambiar la cerradura está bien. Ahora comprueba que la llave vieja no abre y que la nueva sí.
- **Habilidad nueva:** diseñar una pareja de pruebas: uso legítimo permitido y abuso denegado.
- **Cómo se resuelve:** En corregida verifica Alba203 permitido y Alba204 sin datos; después daily permitido y supportAccess rechazado sin cambio. Contrasta con la copia vulnerable del caso.
- **Cómo se llama esto fuera:** Verificación de un arreglo: prueba negativa y prueba positiva.
- **Dónde lo verá en su vida:** Después de cualquier «ya está arreglado» en el trabajo: ¿lo malo ha dejado de pasar?, ¿lo de siempre sigue funcionando?
- **Cómo acaba:** Aguantan los dos. Alba ve su pedido y no el de Bruno. Nico: «¿Siempre va a ser así, con dos pruebas?» Lara: «Siempre.»

**Cierre del acto.** Nico: «Hemos separado las preferencias que puede editar un cliente de las capacidades que no debería concederse. El registro de las 08:54 ya tiene un mecanismo reproducido con el que compararlo, sin confundir ambas pruebas.»

- *Qué se sabe:* La copia aceptaba un campo interno que cambiaba el acceso. Las propuestas conservan pedidos propios y preferencias permitidas y rechazan los cambios indebidos.
- *Qué no:* El registro histórico no identifica a una persona y la reproducción no demuestra que todas las rutas se usaran aquel día.
- *Siguiente pregunta:* ¿Qué ocurre cuando la aplicación acepta un dato y después otra página u otra cuenta lo representa?
- *En el mostrador:* Arturo opina que comprobar permisos uno por uno es perder el tiempo y que con su «pack de seguridad» esto no habría pasado. Nico le pregunta qué comprueba el pack y Arturo cambia de tema. Eso sí: ha traído el rollo de etiquetas que faltaba, y hoy el reparto sale gracias a eso. En el barrio le llaman Arturito. A él no le hace ninguna gracia.


## Acto IV · Cuando el texto se convierte en acción

### 16 · El botón no es la regla

- **Lo pide:** Sam
- **Qué pasa:** A Sam le ha llegado al almacén un pedido de cero botellas. El formulario de la tienda solo deja elegir de 1 a 20. «¿Cómo preparo yo cero botellas?»
- **Qué tiene que resolver el jugador:** Envía una cantidad que incumpla la regla de enteros entre 1 y 20 y consulta lo que quedó guardado.
- **Para entenderlo:** El cartel de «máximo dos por cliente» en la estantería no impide nada. Lo impide la cajera cuando cuenta.
- **Habilidad nueva:** comprobar si una regla de entrada se valida también en el servidor.
- **Cómo se resuelve:** Envía quantity=0 en la copia vulnerable y consulta el pedido. En corregida verifica rechazo de 0 y aceptación de 1, sin cobro real.
- **Cómo se llama esto fuera:** Validación en el cliente frente a validación en el servidor.
- **Dónde lo verá en su vida:** Formularios que «no dejan» poner una fecha pasada, un importe negativo o más caracteres. Si solo lo impide la página, no lo impide nadie.
- **Cómo acaba:** Sam: «O sea, que el desplegable era un cartelito.» Nico pone la regla en el servidor. (En la Temporada 3 le llegará un pedido de menos cinco cajas, por otro lado.)

### 17 · ¿Texto o formato?

- **Lo pide:** Vera
- **Qué pasa:** Vera ha escrito la descripción de la pera y quería «PERA» en negrita, poniendo unos símbolos alrededor. En una pantalla sale la negrita; en otra, salen los símbolos tal cual. Quiere saber cuál de las dos está rota. Nico confirma que las dos recibieron lo mismo.
- **Qué tiene que resolver el jugador:** Guarda el mismo texto en las dos representaciones y distingue texto literal, formato y ejecución.
- **Para entenderlo:** Es la diferencia entre leer en voz alta «abre comillas» y abrir las comillas. Una página puede leer lo que escribes o puede obedecerlo.
- **Habilidad nueva:** distinguir texto mostrado literalmente de HTML interpretado.
- **Cómo se resuelve:** Usa <strong>PERA</strong> en los campos de prueba. Comprueba texto literal en uno y elemento strong en otro, contrastando el dato recibido con el inspector.
- **Cómo se llama esto fuera:** Texto literal frente a HTML interpretado. Es la puerta de entrada al XSS.
- **Dónde lo verá en su vida:** Comentarios, nombres de usuario y reseñas en cualquier web: ¿lo que escribes se enseña tal cual o la página lo interpreta?
- **Cómo acaba:** Nico: «Lo tuyo no estaba mal en ningún sitio, Vera. Lo mío, en uno de los dos». Lara: «Una negrita no es peligrosa. Pero si la página obedece una negrita, ¿qué más obedece?»

### 18 · El camino del mensaje

- **Lo pide:** Sam
- **Qué pasa:** Sam ha descubierto, de broma, que el mensaje de la página de la campaña va escrito en el propio enlace: cambió el texto, se lo mandó a Vera y le salió «Vera, me debes un café» en la web de la tienda. Después se quedó pensando. Quiere saber por dónde pasa ese texto hasta llegar a la página.
- **Qué tiene que resolver el jugador:** Sigue tu marca desde el parámetro de la dirección hasta el elemento donde aparece.
- **Para entenderlo:** Es seguir una carta desde el buzón hasta la mesa de quien la abre. Lo que importa no es la carta: es qué hace con ella quien la recibe.
- **Habilidad nueva:** seguir el recorrido de un dato controlable hasta el lugar donde se inserta en la página.
- **Cómo se resuelve:** Usa mensaje=MARCA-PERA, encuentra #mensaje y relaciona URLSearchParams con la asignación a innerHTML en el fragmento didáctico. Registra entrada, transformación y destino.
- **Cómo se llama esto fuera:** Fuente y destino de un dato (source y sink). Lectura básica de JavaScript.
- **Dónde lo verá en su vida:** Mensajes de «bienvenido, Fulano» o «has buscado tal cosa» que salen de la dirección.
- **Cómo acaba:** El texto acaba metido en la página como si fuera parte de ella. Sam: «¿Y eso es malo?» Lara: «Mañana lo vemos. Con cuidado.»

### 19 · Una acción que la página no esperaba

- **Lo pide:** Mara
- **Qué pasa:** Sam le ha enseñado a Mara la broma del café. Antes de decirle a Nico que quite ese mensaje, Mara quiere ver con sus ojos qué es lo peor que puede hacer un enlace así. Lara lo ha preparado dentro de un recuadro aislado: nada sale de ahí.
- **Qué tiene que resolver el jugador:** Usa la muestra local explicada y contrasta su efecto con una reproducción independiente.
- **Para entenderlo:** Es colar una frase en el guion de un presentador que lee todo lo que le ponen delante. No has entrado en el plató; has escrito en su papel.
- **Habilidad nueva:** demostrar ejecución de JavaScript provocada por una entrada no confiable.
- **Cómo se resuelve:** En la copia vulnerable usa la muestra de imagen con onerror que establece data-demo en #marca. Pide reproducción aislada desde la URL; compara con textContent corregido. La muestra exacta y su explicación están en demonstrationPayload y payloadExplanation; sustituir el nonce por el del run.
- **Cómo se llama esto fuera:** Cross-site scripting (XSS) reflejado, en un marco aislado.
- **Dónde lo verá en su vida:** Enlaces que llegan por correo o mensajería y que llevan «algo más» en la dirección.
- **Cómo acaba:** Mara lo ve en pantalla. «¿Y eso lo puede hacer cualquiera con un enlace?» Lara: «Con esta página, sí. Con la arreglada, no. Mira.» Vera, con las reseñas pendientes en la mano: «Me queda una pregunta».

### 20 · La reseña que permaneció

- **Lo pide:** Vera
- **Qué pasa:** Vera lee todas las reseñas antes de publicarlas. Una clienta ha escrito una con símbolos raros. Pregunta lo que de verdad importa: «Si la publico, ¿le puede pasar algo a quien la lea?»
- **Qué tiene que resolver el jugador:** Guarda la reseña como Alba y consulta su contenido como Bruno para comprobar el efecto en otra sesión.
- **Para entenderlo:** Es la diferencia entre gritar algo en la plaza y dejarlo escrito en el tablón: lo del tablón lo lee todo el que pase, mañana también.
- **Habilidad nueva:** comprobar si una entrada peligrosa se almacena y afecta a otra sesión de laboratorio.
- **Cómo se resuelve:** Como Alba guarda la muestra explicada en reseña de pruebas. Carga esa reseña como Bruno en contexto limpio. Verifica marca y almacenamiento; en corregida no debe ejecutarse.
- **Cómo se llama esto fuera:** XSS almacenado: lo que escribe una persona afecta a otra.
- **Dónde lo verá en su vida:** Reseñas, comentarios, foros, nombres de perfil. Lo que una persona guarda y otra abre.
- **Cómo acaba:** Vera: «Entonces hago bien en leerlas antes.» Lara: «Haces bien. Y ahora la página tampoco las obedece.» Fin de la primera revisión.

**Cierre del acto.** Lara: «La revisión ya distingue lo que se guarda, cómo se representa y qué recibe otra sesión. Hemos comprobado el fallo y también una entrada cotidiana que debe seguir funcionando. El cuaderno permite explicar esas diferencias.»

- *Qué se sabe:* Se observaron reglas que solo estaban en el formulario y efectos de interpretación en una o más sesiones. Las comparaciones se repitieron de manera independiente.
- *Qué no:* Los nuevos hallazgos de revisión no prueban que fueran parte del incidente de Alba.
- *Siguiente pregunta:* ¿Puedes defender tu informe citando una prueba y un límite para cada conclusión? Esta temporada termina con ese balance.
- *En el mostrador:* Arturo deja una tarjeta nueva: ahora también instala «contadores de afluencia». Mara la guarda en el cajón sin decir que sí ni que no. Vera se ha dado cuenta de que este mes Mara ha pedido pruebas tres veces antes de decidir algo.

## Archivos

- Texto de cada expediente: `content/es/chapters/chapter-NN.json` y sus cuatro pistas en `chapter-NN/`.
- Guía de Lara: `content/es/classroom/coach.json`. Reglas de cada expediente: `chapter-runtime.json`.
- Soluciones: `content/es/instructor/`.
- Verificadores: `services/scenario-runner/act-one.ts` … `act-four.ts`.
- Escenas de cierre: `content/es/campaign/act-scenes.json`.

**Interfaz construida:** los pasos son navegación de teclado; la guía de tienda se abre compacta y recuerda el siguiente paso. Las casillas de tienda se sincronizan con el aula para la misma ejecución. El registro integrado permite consultar datos acotados de peticiones propias sin sustituir a Red. Las etiquetas de revisión se reparten entre los días 1–6; los registros históricos conservan sus horas.
