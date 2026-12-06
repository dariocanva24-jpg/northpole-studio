Carpeta de audio de Dos Mañanas
===============================

1) MÚSICA DE FONDO en bucle (volumen 40%, baja a 15% mientras habla la voz):
   - /public/audio/navidad.mp3   -> Papá Noel / Santa Claus  (caso "navidad")
   - /public/audio/reyes.mp3     -> SS. MM. los Reyes Magos   (caso "reyes")

2) MAGIA puntual (se reproduce UNA vez, al abrir la carta y al abrir el certificado):
   - /public/audio/magia.mp3     -> caso "magia"

3) Opcional — saludo pregrabado de 3-4 s antes de la lectura dinámica:
   - /public/audio/intro_santa_es.mp3
   - /public/audio/intro_reyes_es.mp3
   - /public/audio/intro_santa_en.mp3

Si un archivo no existe, la app NO falla: cae automáticamente al sintetizador
Web Audio y a la voz neuronal. Para comprobar en producción que quedaron bien
subidos (debe devolver 200 y content-type audio/mpeg):

   curl -sSI https://dos-mananas.pages.dev/audio/navidad.mp3 | head -3
   curl -sSI https://dos-mananas.pages.dev/audio/reyes.mp3   | head -3
   curl -sSI https://dos-mananas.pages.dev/audio/magia.mp3   | head -3
