# Cómo jugar a Última Gota

## Empezar

```sh
npm run jugar
```

Se abre el escritorio en **http://localhost:4310**. Si otra copia del juego ocupa los puertos, el lanzador te avisa: ciérrala en su terminal. Para parar el juego, pulsa **Ctrl+C** en la terminal.

En el menú de la izquierda están las seis temporadas. Puedes empezar por la que quieras, aunque están pensadas en orden.

## Temporada 1 · Buzón de casos

1. **Lee el encargo** y escribe qué crees que va a pasar. No hace falta acertar.
2. **Prepara la tienda** y pulsa **Abrir tienda**. Se abre en otra pestaña, en **http://127.0.0.1:4311**.
3. **Investiga** en la tienda con las herramientas de tu navegador (F12, o clic derecho y «Inspeccionar»).
4. **Vuelve al escritorio** y apunta lo que has visto. Pulsa **Comprobar mi prueba**.
5. Si el caso tiene arreglo, elige una propuesta y compruébala.
6. Lee qué se ha demostrado y qué sigue sin saberse.

**Necesito ayuda** abre las pistas, de menos a más. Pedirlas no resta nada.

## Temporada 2 · Terminal

1. Lee el encargo de quien te escribe.
2. Trabaja en la terminal. A la derecha están las órdenes que puedes necesitar; `help` las lista y `man orden` da un ejemplo.
3. Contrasta los datos que pide el encargo con lo que ves en la terminal. Los accesos de los últimos niveles se reconocen al demostrarlos. Solo el token codificado y el número de serie conservan una clave que entregar.

Atajos: **↑** recupera la orden anterior, **Tab** completa nombres, **Ctrl+L** limpia, **Ctrl+C** cancela una pregunta de contraseña.

## Temporada 3 · Portal web

Trabajas en un navegador que vive dentro del juego. Tiene cinco pestañas:

- **Página:** el portal tal como lo ve una clienta.
- **Código:** lo que el portal ha enviado, incluido lo que no se pinta.
- **Red:** cada petición enviada y su respuesta.
- **Cookies:** las que guarda tu navegador de práctica. Se pueden editar.
- **Mesa:** para escribir o retocar una petición a mano.

El portal reconoce el resultado del encargo. Elige una corrección y vuelve a probar el abuso y el uso normal: las dos comprobaciones abren el siguiente nivel. Si lo dejas hecho un lío, **Reiniciar el portal** lo devuelve al principio.

## Temporada 4 · El obrador

Portal y terminal trabajan juntos sobre el mismo sistema:

- **Portal de práctica:** envía peticiones `GET` y `POST`, cambia el origen desde el que salen o desmarca la sesión, y revisa **Página** y **Red**.
- **Terminal:** ejecuta órdenes dentro de la máquina que hay detrás del portal.

Cada nivel se completa al demostrar el efecto en el sistema, sin clave final. Cuando el caso pide un arreglo, eliges la corrección y repites las dos pruebas: que el abuso quede bloqueado y que el uso legítimo siga funcionando. **Reiniciar el escenario** restaura las máquinas de ese nivel y conserva logros y notas.

## Temporada 5 · La revisión

En **Temporada 5 · Revisión**, la terminal trabaja sobre dos redes. `help` explica el alcance, las cuentas autorizadas y cómo usar el obrador como equipo intermedio. Los túneles se pueden listar y cerrar; conocer una dirección no basta para llegar a ella.

En el tablero asignas equipos y contrastas observaciones. El domingo recuperas fuentes históricas, conviertes sus horas, ordenas sucesos y unes solo lo que comparta una prueba. Al final separas conclusiones por certeza, eliges medidas con responsable y compruebas tanto los accesos como la facturación. No hay respuestas escritas obligatorias.

**Restablecer la copia** permite repetir un escenario sin perder notas, ayudas ni niveles cerrados. Los documentos de otros comercios quedan fuera del permiso de revisión.

## Temporada 6 · La guardia

En **Temporada 6 · Guardia**, empiezas por leer un día normal en el visor. Filtra y aplica; abre cada línea para ver su dato original. Los selectores del encargo solo ofrecen registros que hayas abierto. Agrupa fallos y amplía el periodo cuando necesites comparar días.

Los documentos y correos se leen dentro del juego: no se ejecutan enlaces ni adjuntos. En la **mesa de medidas**, elige el alcance y pulsa **Aplicar medida**. Puedes deshacerla. Mira qué luces cambian y ejecuta las dos pruebas: **Comprobar lo indebido** y **Comprobar el trabajo legítimo**. Cada cambio obliga a repetir ambas.

Al recuperar precios, compara con la tarifa y comprueba los pedidos de la mañana, incluidos dueño e importe. No hay cronómetro. **Restablecer el escenario** permite volver a probar sin perder notas ni niveles cerrados.

## En las temporadas 2, 3, 4, 5 y 6

- **Las ayudas** las dan los personajes: quien estaba allí, Nico, la libreta de Lara y Lara. No penalizan.
- **El cuaderno de campo** es opcional. Si apuntas qué has visto y dónde lo volverías a mirar, se guarda y puedes descargarlo.
- **Las curiosidades** son hallazgos escondidos que ningún encargo pide. Enseñan un código que empieza por `CT-`.

## Guardar la partida

Se guarda sola. En **Guardar y recuperar** puedes:

- **Descargar una copia de seguridad** con las seis temporadas y tus notas.
- **Generar un código de recuperación** antes de borrar las cookies o cambiar de navegador.
- **Cambiar de alumno** en el mismo ordenador.

**Reiniciar esta copia** (Temporada 1) solo rehace ese expediente; conserva notas y logros.

## Para clases y pruebas

En **Guardar y recuperar** puedes unirte al grupo de un profesor o activar un registro local de tus intentos. Puedes detenerlo, descargarlo o borrarlo cuando quieras.

La **Mesa del profesor** (enlace al pie de la página) pide el código que el lanzador guarda en un archivo privado al arrancar. Permite crear grupos, ver el avance y valorar con una rúbrica. El seguimiento de acciones y ayudas cubre las seis temporadas; la rúbrica de evidencias conserva el trabajo de T1.

El cuaderno común reúne las temporadas con búsqueda y enlaces para editar notas. La pared del obrador muestra hojas cuando las consigues. Puedes aparcar un encargo, cambiar de temporada y volver: la progresión interna sigue ordenada. T2/T3 conservan el escenario al recargar y reiniciar el servicio; una copia histórica conserva logros y notas, con escenarios nuevos. Las copias automáticas antiguas explican sus límites al restaurarlas.
