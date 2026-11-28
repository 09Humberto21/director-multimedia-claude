# 🧠 Guía de prompts: cómo hablarle a tu Director

Claude rinde al máximo cuando le hablas como a un **editor profesional de tu equipo**: con contexto, con lo que quieres lograr y con libertad para proponer. Estos son los prompts que más resultado dieron.

---

## 1. La regla de oro: contexto + intención + límites
❌ *"Edita este video."*
✅ *"Este clip es de la prédica del domingo sobre la fe. Quiero que se haga viral en Instagram y TikTok. **No modifiques su voz natural**, haz cortes limpios entre silencios y que las palabras terminen completas. Pon efectos visuales que resalten las frases clave, sincronizados con lo que dice. Nada genérico ni robótico. Pregúntame todo lo que necesites antes de empezar."*

## 2. Pídele que estudie TODO antes de editar
> *"Estudia TODO el video segundo por segundo para que entiendas lo que dice, y después pregúntame lo necesario antes de iniciar."*

Así Claude encuentra el mejor gancho, los tropiezos que hay que cortar y las frases más fuertes.

## 3. Dale referencias (lo que más sube el nivel)
> *"Estos son los perfiles que admiro: @perfil1, @perfil2. Estúdialos súper bien, cada detalle, para llevar nuestra página a ese nivel."*

> *"Te subo 3 videos a la carpeta Referencia: quiero que los subtítulos se vean así de premium. Aprende y adecúa la plantilla."* → usa **`/referencia`**

Claude analiza tipografía, colores, animaciones, ritmo y sonido, y **mejora la plantilla** para todos los videos siguientes.

## 4. Datos sensibles: decide tú
> *"Deja un espacio para los datos de donación; los pongo yo en Edits de Instagram."*
> *"Pon la cuenta de forma bonita, suave y sutil: Banco X, cuenta de ahorro 0000…, titular Nombre."*

Claude **nunca inventa** cuentas ni cifras.

## 5. Corrige con detalle (es normal iterar)
Cuando veas las muestras, di exactamente qué no te gusta y por qué:
> *"El cuadro de la cuenta se ve muy morado y gigante, tapa a la persona. Hazlo transparente, más pequeño y que no sature."*
> *"Las fotos tapan la cara. Ajústalas."*
> *"Ponle efectos de sonido pequeños a esos detalles."*

Claude anota lo que apruebas y rechazas en `perfil.md` ("Preferencias aprendidas") para no repetir errores.

## 6. Pide dos versiones de audio
> *"Hazme una versión con fondo musical suave y otra sin música para ponerle una canción en tendencia en TikTok/Instagram."*

## 7. Pídele que se supere
> *"Me gustó mucho; ¿qué mejorarías para que sea aún más pro?"*
> *"Busca librerías o herramientas que aporten visibilidad y viralidad, y úsalas si valen la pena."*

## 8. Mientras trabaja
- *"¿Cuánto falta para que termine el render?"*
- *"Avísame cuando termine."*
- Siempre **mira las muestras con sonido** (mejor con audífonos) antes de publicar.

---

## Plantilla rápida para copiar
```
/clip
Este clip es de [quién] hablando de [tema] para [Instagram/TikTok/Facebook].
Objetivo: [que se haga viral / invitar al evento / recaudar para X].
- No modifiques su voz natural; cortes limpios entre palabras.
- Gancho fuerte en los primeros 3 segundos.
- Resalta: [frases, cifras, fechas, lugares].
- Referencias de estilo: [perfiles o videos].
- Datos: [nombres exactos, @usuarios, fecha, cuenta o "deja el espacio"].
- Música: dos versiones (con pad y para canción en tendencia).
Nada genérico ni robótico. Pregúntame todo antes de empezar.
```

---

## 9. Lo que más subió el nivel (aprendido en producción)
- **"Muéstrame la previa en fotos antes de renderizar."** Ahorra horas: corriges en fotos, no en videos.
- **"Dame 3 opciones distintas."** Cuando algo no te convence, pide 3 caminos: Reino Editorial, Cine dorado y Panel dividido.
- **"Quita lo de casa."** Chistes internos, nombres de hermanos y comentarios técnicos no le dicen nada a alguien de afuera. Solo lo que impacta.
- **"Que los textos vayan arriba, sin tapar a la persona."** Y nada de colores saturados: perla, champán y vidrio.
- **Pásale referencias de diseño** (TikToks de diseñadores, webs de lujo). Claude estudia por qué se ven premium y lo traslada al video.
- **Flow:** genera lo que Claude te pida, guárdalo con los nombres exactos (T01.mp4, M01.mp3…) y él lo monta solo.
