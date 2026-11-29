# Flyers de eventos con Google Flow (aprobado el 28-nov-2026)

Caso real: flyer 3:4 de una cena navideña de aniversario con un pastor invitado. Ganó el concepto **A · Noche de Gala**.

## Proceso
1. **Escuchar o leer el pedido** (si es un audio, transcribirlo con Faster-Whisper) y sacar el objetivo real: a quién presenta y **qué vende** (por ejemplo, las tarjetas de $10).
2. **Preguntar solo lo que falta**: título exacto de la persona (Profeta o Pastor), si va acompañado, fecha, hora, lugar, precio y nombre del evento.
3. **3 conceptos** distintos, con los prompts de los 3 para probar en Flow:
   - **A · Noche de Gala**: negro terciopelo, retrato con luz de contorno dorada, número gigante en oro detrás de la persona, rama de pino con cinta borgoña, sello de lacre con el precio.
   - **B · Portada de revista**: pergamino crema, duotono azul noche y oro, título de revista en Didone.
   - **C · La Mesa del Rey**: banquete cinematográfico con velas y la persona en la cabecera.
4. Guardar los prompts en `Proyectos\<flyer>\PROMPTS_FLOW.md` y **abrirlo en el Bloc de notas** si el panel de la app no lo muestra.

## Reglas del prompt
- Técnico en **inglés**; los textos exactos van **entre comillas y en español**, con jerarquía (arriba, título, nombre, franja de datos, precio).
- Ingrediente: **solo la foto de la persona**, con `Keep his face, features, skin tone and expression 100% identical to the reference`. **No subir el logo** (Flow lo deforma): se pega en Canva o CapCut.
- Paleta de 3–4 colores, retícula estricta y márgenes amplios. La Navidad se insinúa (pino, cinta, bokeh): nada de Santa, nieve ni dibujos animados.
- Lista de prohibiciones (letras 3D biseladas, purpurina, textos extra, marcas de agua) y "Spelling must be exact, including accents."
- Terminar con `Render only the text listed above.`
- Cada concepto lleva una **versión limpia** (deja libre el 15–18 % de abajo) para poner los datos en Canva si Flow escribe mal la Ñ, el ° o el $.

## Después
El flyer elegido se reutiliza en el **cierre del video** (plantilla `plantilla_invitacion_16x9`). Si ya existe otra invitación del mismo evento, va como segundo flyer.
