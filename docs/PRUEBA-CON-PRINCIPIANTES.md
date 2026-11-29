# Prueba con principiantes

Protocolo para observar a personas reales jugando. Cubre las seis temporadas. La mesa del profesor registra actividad de T2–T6 con consentimiento; la rúbrica de evidencias sigue centrada en T1. Siéntate al lado, no dictes y apunta.

Qué mirar en las Temporadas 2 y 3: si entiende quién le pide qué; si sabe por dónde empezar sin abrir ayudas; qué ayuda le desatasca; y si, al cerrar el nivel, sabe decir con sus palabras qué ha hecho y dónde lo volvería a mirar. El nivel 4 de la Temporada 3 es el más exigente.

Estado: preparado para ejecutar con 3–5 personas. Las sesiones automatizadas del proyecto no son participantes reales y no validan que el contenido se entienda.

## Preparación

1. Arranca con `npm run jugar`. El laboratorio es local: para este piloto usa un ordenador con perfiles de navegador separados. No publiques los servicios para reunir alumnos remotos.
2. Entra en «Mesa del profesor» con el código de la terminal. Crea un grupo y guarda su invitación. No uses nombres completos; basta un alias como P01.
3. En cada perfil de alumno abre «Guardar y recuperar», escribe su alias al empezar e introduce el código del grupo. La persona debe aceptar compartir su avance y explicaciones. También puede activar el registro sin unirse a un grupo.
4. Explica que puede pedir pistas y que no se está evaluando su rapidez. El botón «Me he atascado» señala una dificultad; no revela una solución ni resta puntos.

## Sesiones

Primera sesión: casos 1–5. Deja que la persona explique qué cree que debe hacer antes de intervenir. Anota las palabras que no comprende, dónde busca una acción y qué esperaba al pulsarla. No le dictes rutas ni respuestas. Si necesita ayuda, utiliza las pistas del juego por orden y anota cualquier ayuda verbal externa: esa ayuda no se registra automáticamente.

En los siguientes encuentros continúa 6–10, 11–15 y 16–20, con descansos a elección del participante. Para probar un acto avanzado, usa el mismo progreso ya obtenido; una campaña importada es histórica, no una demostración nueva. No obligues a completar veinte casos en una sesión.

Al llegar a cada repaso pide que justifique qué control eligió y qué conclusión permite. Pregunta «¿Qué falta para afirmar que ocurrió durante el incidente?». En 14 observa si los dos bloques ayudan a distinguir sesión, permisos y contenido; en 18, si puede trasladar la lectura del saludo al fragmento de la investigación. En 11 anota navegador y si utilizó el reenvío nativo o la mesa.

## Registro y revisión

El registro local conserva hasta 5000 acciones por perfil: fecha, campaña, generación, expediente, acción, estado HTTP y tiempo de respuesta de las operaciones. Cuenta intentos de evidencia, niveles de pista solicitados, guía acompañada y avisos explícitos de atasco. Los intervalos entre acciones incluyen descansos: no equivalen a tiempo de estudio. Los errores técnicos se presentan aparte de los rechazos de validación. No se guardan cuerpos de peticiones, contraseñas ni pulsaciones.

El profesor ve solo los integrantes de sus grupos: progreso, ayudas y explicaciones de evidencia. Valora cuatro criterios de 0 a 2 —prueba, razonamiento, límites y aplicación— con un comentario. Es una revisión humana; acertar opciones o terminar un caso no concede automáticamente una puntuación de comprensión. Si no has observado aplicación independiente, deja ese criterio sin valorar hasta tener evidencia. Puedes guardar una valoración parcial con al menos un criterio; los demás quedan como «sin observar», sin convertirse en ceros.

Descarga CSV/JSON del grupo al terminar cada sesión. Cada alumno puede descargar su registro y los comentarios, detener el registro, borrar sus acciones o dejar de compartir con el grupo. Detener el registro conserva los eventos anteriores; borrar acciones conserva el progreso y las rúbricas. Dejar el grupo retira el acceso del profesor a ese perfil; las exportaciones que ya se hayan descargado son copias independientes.

Conserva una hoja de observación con: alias, caso, acción que esperaba, dificultad concreta, ayuda externa y explicación que dio. Evita datos personales innecesarios. Compara lo observado con los contadores: un número alto de intentos sin contexto no explica el problema.

## Decidir qué cambiar

Tras las primeras 3–5 personas, prioriza bloqueos que se repitan en dos o más sesiones, pistas que nadie entiende y controles que se acierten sin poder explicarlos. Revisa un obstáculo cada vez y repítelo con una persona nueva. Registra las sesiones efectivamente realizadas y sus límites; no sustituyas esa evidencia por los recorridos automáticos.

## Cambios de herramienta y descanso

Distribuye estos tramos en sesiones con descansos; no pidas recorrer las 117 misiones a una sola persona:

- T1-1 y 2: reconocer a Sam, encontrar la primera acción, distinguir encargo y ayuda.
- T2-1–3 y 6: contrastar la fuente y sus datos sin pegar un código; observar si explica lo leído. T2-18: dejar una conexión pendiente, descansar, recargar y continuar.
- T3-1 y 5: búsqueda corriente, experimento, propuesta incorrecta, corrección, repetición del abuso y del uso normal. Observar si Mesa y Red conservan el contexto. T3-17 usa una copia anterior etiquetada: preguntar qué versión cree estar revisando.
- T4-1 y 13: cambiar entre portal y terminal; comparar los resultados y conservar el uso de Sam.
- T5-12 y 15: reunir originales, citar procedencia y relacionar recibos con la agenda. Preguntar qué se sabe y qué falta sobre Dani; una fecha coincidente no revela una conversación.
- T6-1, 15 y 18: leer un original próximo, observar una medida demasiado amplia, deshacerla y recuperar sin perder pedidos. T6-20: comparar contrato y permiso; observar si distingue selección de medida aplicada.
- Tras cualquier tramo, volver al día siguiente sin explicación del observador: comprobar «Dónde lo dejaste», notas y siguiente tarea.

Registra dónde piensa que se ha guardado su trabajo, qué cree que hace reiniciar y qué entiende por copia histórica. Las ayudas son gratuitas; abrir la última es una petición explícita, sin confirmación adicional. No interpretes el silencio o una lectura larga como atasco. Los recuentos y duraciones de respuesta del registro técnico no son una nota ni tiempo de aprendizaje.
