# App de tests del temario: diseño

Fecha: 2026-12-12 · Pedido por Israel

## 1. Para qué y por qué

Israel quiere una app parecida a las de los tests de autoescuela para preparar **todos los exámenes tipo test de la carrera**, porque se le dan mal. La va a usar en el móvil a cualquier hora, sobre todo cuando repasa antes de un examen. También quiere **compartirla con su pareja**, y cada uno tiene que llevar su propio progreso.

Las preguntas tienen que salir **solo de los archivos del temario** que él aporte. La primera asignatura es Anatomía: 7 PDFs que son diapositivas de PowerPoint exportadas, unas 430 páginas, y muchas son casi solo láminas de atlas. Después irá añadiendo más asignaturas.

## 2. Objetivos, no-objetivos y anti-objetivos

**Objetivos**
- Preguntas tipo test con **5 opciones** y una sola correcta.
- Si fallas una pregunta, la app te dice **la página del PDF** donde está la respuesta y te da **una explicación breve**.
- **Test por tema:** 40 preguntas de un solo PDF.
- **Test general:** 40 preguntas mezclando todos los temas de la asignatura.
- **Repasar fallos:** preguntas que has fallado.
- **Porcentaje de aciertos y de fallos** siempre al día, tanto el total como el de cada tema.
- **Historial** de todos los tests hechos. Cualquiera se puede abrir para revisar las preguntas, la respuesta que diste, la correcta, la página y la explicación.
- Puntuación como en el examen real: **cada 3 fallos se resta 1 acierto**.
- Que se pueda **instalar en el móvil** con su propio icono y que **funcione sin conexión**.
- Que haya muchas preguntas, para que en la práctica no se acaben.

**No-objetivos**
- No hay cuentas, usuarios ni servidor. El progreso de cada persona se queda en su móvil.
- No es una app de tienda (Android o iPhone).
- No genera preguntas con IA dentro de la app. Israel lo descartó.
- **Por ahora no hay preguntas sobre dibujos** (lámina con flecha). Israel lo pidió y luego lo retiró. Queda para más adelante, si hace falta.
- No permite subir PDFs desde la propia app. Las asignaturas nuevas pasan por Claude (ver §6).

**Anti-objetivos**: cosas que harían fracasar la app aunque funcione.
- **Una pregunta con la respuesta equivocada, o con información que no está en el temario.** Estudiaría algo falso justo antes del examen. La exactitud importa más que la cantidad.
- Que la página indicada no sea la correcta.
- Que la nota que muestra la app no se parezca a la que sacaría en el examen.

## 3. Restricciones

- Lo que el usuario ve está en **español**.
- Se aloja en **GitHub Pages**, y en la versión gratuita el repositorio tiene que ser **público**. Por eso cualquiera con el enlace puede ver la app y las preguntas (las láminas y los PDFs no se publican). Israel lo aceptó para poder compartirla con su pareja. Para reducirlo: la dirección es poco obvia, la app lleva `noindex` y un `robots.txt` que pide a los buscadores que no la indexen, y el enlace no se publica en ningún sitio. Claude solo puede crear repositorios **privados**, así que Israel tendrá que cambiarlo a público con un clic en la configuración de GitHub (o crearlo él directamente como público).
- La "página" de cada pregunta es **el número de página del PDF**, que es el número de diapositiva.
- Los PDFs están en la carpeta de archivos del proyecto. Cada asignatura nueva llegará igual: PDFs, uno por tema.

## 4. Enfoques considerados

**Origen de las preguntas**
- **A) Banco de preguntas generado y revisado por Claude a partir de los PDFs (elegido).** No cuesta nada usarlo y cada pregunta se comprueba antes de entrar. El banco es finito, pero muy grande, y se baraja.
- B) IA que genera las preguntas en el momento dentro de la app. Son infinitas, pero hace falta una clave de pago y las preguntas no pasan revisión. Israel la descartó.

**Cómo llega al móvil**
- **2) App web instalable (PWA) en GitHub Pages (elegida por Israel, para poder compartirla con su pareja).** Tiene icono, funciona sin conexión y cada persona lleva su progreso. Por contra, es pública para quien tenga el enlace y el progreso no se sincroniza entre dispositivos.
- 1) Página privada en Claude con el progreso guardado en la cuenta. Claude la recomendó, pero Israel la descartó porque compartirla con su pareja era más complicado.
- App nativa de tienda: descartada por el trabajo que supone para dos personas.

## 5. Cómo funciona la app (decidido)

**Pantallas**
```
INICIO                         TEST (pregunta 7/40)
Asignatura: Anatomía ▾         ¿Qué estructura deriva del…?
Aciertos 72% · Fallos 28%      ( ) A …  ( ) B …  ( ) C …
[ Test por tema   ]            ( ) D …  ( ) E …
[ Test general    ]            [Dejar en blanco]
[ Repasar fallos  ]            [Anterior]      [Siguiente]
[ Historial       ]            [Corregir]
                               RESULTADO
                               28 ✓ · 9 ✗ · 3 en blanco
                               Nota: 28 − 9/3 = 25 / 40 → 6,25
                               ✗ P7: tu respuesta C, correcta B
                                 Página 14 de "Aparato urinario" · explicación…
```

- **Tests de 40 preguntas** que se **corrigen al final**, como en la autoescuela. Puedes moverte entre preguntas y cambiar respuestas antes de corregir.
- **Se puede dejar en blanco.** Una pregunta en blanco ni suma ni resta. *(Lo supuso Claude y Israel no lo ha corregido.)*
- **Nota** = aciertos − fallos ÷ 3, con mínimo 0. Se muestra sobre 40 y sobre 10.
- **Porcentaje de aciertos y fallos** = aciertos o fallos ÷ preguntas respondidas (las que están en blanco se cuentan aparte). Se calcula por asignatura y por tema con todas las preguntas que hayas contestado, y se actualiza al corregir cada test.
- **Selector de asignatura** en la pantalla de inicio. Todo lo demás (modos, estadísticas, historial) es de la asignatura que tengas elegida.
- Si un tema tiene menos de 40 preguntas, el test usa todas las que haya.

**Elección de preguntas** *(decisiones de Claude)*
- Test general: las 40 preguntas se reparten entre los temas en proporción a cuántas preguntas tiene cada uno.
- Dentro de cada test salen primero las preguntas que nunca has visto, y después las que viste hace más tiempo. Una pregunta no se repite dentro del mismo test. El orden de las 5 opciones se baraja cada vez.
- Repasar fallos: preguntas cuya última respuesta fue un fallo. Salen de la lista en cuanto las aciertas. También son tests de hasta 40 y cuentan para las estadísticas y el historial.

**Datos de cada persona**: se guardan en el móvil (IndexedDB) y nunca salen de él.
- Por cada pregunta: veces vista, aciertos, fallos, última respuesta y fecha.
- Por cada test: modo, tema, fecha, las preguntas en el orden en que salieron, el orden de las opciones, la respuesta dada, aciertos, fallos, en blanco y nota.
- *(Decisión de Claude)* Un botón para **exportar o importar una copia de seguridad** en un archivo, para no perder el progreso al cambiar de móvil.

**Sin conexión**: un service worker guarda la app y todos los bancos de preguntas. Solo es texto, así que ocupa poco.

## 6. Generación del banco de preguntas (decidido)

Lo hace Claude dentro de este proyecto cada vez que Israel sube una asignatura nueva. El resultado se sube al repositorio y GitHub Pages lo publica.

1. **Extraer** el texto de cada página (`pdftotext`) y una imagen de cada página. Las páginas que son solo título o índice se saltan.
2. **Escribir preguntas**: entre 5 y 10 por página con contenido, según cuánta información tenga. Cada pregunta lleva:
   - el enunciado, 5 opciones y cuál es la correcta. Las opciones falsas tienen que ser creíbles y sacadas del mismo temario. Nada de "todas las anteriores" ni "ninguna de las anteriores".
   - el **tema** (PDF) y la **página** donde se apoya la respuesta,
   - una **explicación breve** (1 o 2 frases) de por qué la correcta es la correcta, basada en esa página.
3. **Diapositivas que son sobre todo láminas**: no se hacen preguntas de imagen. Las etiquetas de la lámina, que Claude lee en la imagen de la página, sirven como fuente para preguntas de texto (por ejemplo, "¿Qué atraviesa el agujero yugular?"). La página indicada sigue siendo la de esa lámina.
4. **Revisión**: una segunda pasada comprueba cada pregunta contra el texto o la imagen de su página. Se mira que la respuesta correcta esté en esa página, que ninguna opción falsa también sea correcta según el temario y que la explicación sea fiel. Si una pregunta falla, se arregla o se descarta.
5. **Formato**: un archivo JSON por tema, junto a sus imágenes, y un índice de la asignatura. Cada pregunta tiene un id estable para que el progreso se conserve aunque se añadan preguntas.

## 6b. Errores y versiones nuevas del temario *(decisiones de Claude)*

- **Botón "Reportar error"** en cada pregunta, tanto durante la revisión como en el historial. Copia al portapapeles el id de la pregunta, el enunciado, las opciones y un comentario opcional. Usa el menú de compartir del móvil si está disponible. El texto se pega en este proyecto y Claude corrige la pregunta y la vuelve a publicar. Así no hace falta servidor.
- **Ids estables**: el id de cada pregunta se forma con el tema y un hash de su contenido, no con su posición. Si sale una versión nueva de un PDF (por ejemplo, "ACTUALIZADO"), se vuelve a generar ese tema. Las preguntas que no cambian conservan su id y tu progreso. Las que cambian o desaparecen dejan de contar en las estadísticas y en "Repasar fallos". El **historial** guarda una copia completa de cada pregunta tal como salió, así que los tests antiguos se pueden seguir revisando aunque la pregunta haya cambiado.

## 6c. Plazos y dispositivos (respuestas de Israel)

- **Los dos usan Android** (Chrome). La app se instala desde el aviso "Añadir a pantalla de inicio" o "Instalar app" del navegador. No hace falta preparar nada especial para iPhone.
- **El examen de Anatomía es dentro de una semana (hacia el 18-19 dic 2026) y entran los 7 PDFs.** Por eso el trabajo se hace por fases *(decisión de Claude)*:
  1. La app funcionando con 1 o 2 temas ya revisados, lo antes posible (objetivo: 1-2 días).
  2. Se van añadiendo los demás temas a medida que pasan la revisión. Los 7 deberían estar como muy tarde unos 3 días antes del examen, para que quede tiempo de practicar.
  3. Primero se hace una pasada de unas 5 preguntas por página para cubrir todos los temas. Si queda tiempo, se amplía hasta 10. Antes que muchas preguntas, que no haya ninguna errónea.
- El orden de los temas lo decide Claude según su tamaño. Si Israel prefiere empezar por los que más le cuestan, puede decirlo.

## 6d. Decisiones de Claude que conviene revisar

Ninguna de estas la pidió Israel expresamente:
- Se puede dejar en blanco, y una pregunta en blanco ni suma ni resta.
- El modo "Repasar fallos" y el botón para reportar errores.
- Las preguntas de un test se eligen priorizando las que no has visto.
- La copia de seguridad del progreso.
- El trabajo va por fases (§6c).

## 7. Lo que se deja a quien lo construya

- Tecnología concreta (vanilla JS o un framework pequeño), estilo visual y diseño adaptado a móvil.
- La estructura exacta del JSON y de las carpetas del repositorio.
- Los scripts de extracción y de recorte, siempre que cumplan §6.
- El nombre del repositorio, que no debe ser obvio.
