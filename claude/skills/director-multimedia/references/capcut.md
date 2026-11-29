# CapCut (útil si el usuario tiene CapCut, mejor si es Pro)

## Qué conviene y qué no
- **Lo principal se hace en la computadora con Claude** (Remotion, ffmpeg, earshot): es más rápido, más fino y con mejor calidad.
- **CapCut solo aporta lo que no tenemos**: audios en tendencia, su biblioteca de música y efectos con licencia, y herramientas de un clic (reducción de ruido, reencuadre, subtítulos automáticos para material crudo).
- **No usar la IA de CapCut (auto cut, agente) sobre un video ya terminado**: vuelve a cortar y rompe la intro, los subtítulos y la sincronía. Sirve para **material crudo** (por ejemplo, un recap rápido desde el celular).

## Opción rápida (preferida): receta para el celular
El celular exporta en el mismo teléfono, sin descarga desde la nube, y el usuario lo hace en ~2 minutos. Formato:
> 1. Nuevo proyecto → importar `<video>.mp4`
> 2. Audio → Sonidos → buscar **"<término en inglés>"** → elegir *<pista>*
> 3. Tocar la música → Volumen **15** (en el celular es de 0 a 100; 15 ≈ −20 dB) → Fundido: entrada **1.5 s**, salida **3 s**
> 4. Recortar la música al final del video
> 5. Exportar → **1080p · 30 fps** (tasa de bits alta si deja)

## Opción guiada: CapCut Web con Claude in Chrome (probado el 28-nov-2026)
Funciona, pero es **lento** (~30 pasos para una música) y la descarga desde la nube tarda. Solo si el usuario lo pide.
- El usuario ya tiene la sesión iniciada en su Chrome. Claude nunca escribe la contraseña.
- `file_upload` solo admite **10 MB**: los videos más pesados los arrastra el usuario (abrirle el Explorador con el archivo seleccionado).
- **Buscar en inglés** ("christmas bells", "silent night piano"); en español salen resultados sin relación.
- Agregar: pasar el mouse por el resultado → botón **+** a la derecha (se agrega en el cursor de reproducción: ponerlo en 0 antes).
- Recortar: clic en la regla en el segundo final → seleccionar el clip → **Dividir** (1er ícono) → seleccionar el sobrante → Supr.
- Panel **Básico** (derecha): volumen en dB y fundidos de entrada y salida.
- Exportar → **Descargar**: viene en **720p** y "calidad recomendada". Cambiar a **1080p · Alta calidad · 30 fps**. Sale a ~7.8 Mbps.
- Cerrar los avisos amarillos de ayuda que aparecen la primera vez.

## Por qué no el CapCut de escritorio
La extensión solo controla Chrome. El programa de escritorio requeriría control de toda la pantalla (igual o más lento) y sus proyectos están **cifrados**, así que no se pueden escribir directamente.
