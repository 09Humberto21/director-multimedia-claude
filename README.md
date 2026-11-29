# 🎬 Director Multimedia para Claude Code

Convierte a **Claude Code** en tu **director creativo y editor de video**: le das un clip de ~3 minutos (una prédica, un testimonio, un anuncio) y te devuelve un Reel/TikTok de nivel profesional:

- ✂️ **Cortes limpios entre palabras**, sin tocar la voz natural de quien habla.
- 🔤 **Subtítulos premium**: jerarquía de tamaños, a la altura del pecho, palabra por palabra, palabras clave con resplandor.
- 💎 **Diseño "Reino Editorial"** (nivel UI/UX de lujo): titulares en serif editorial ARRIBA de la persona, cifras gigantes que cuentan, tarjetas de vidrio esmerilado, versículos en vidrio y movimiento suave tipo Apple. Hay otros 2 estilos: **Cine dorado** y **Panel dividido**.
- 🎥 **Material de Google Flow**: Claude te escribe los prompts (`/flow`), tú generas escenas, imágenes y música en Flow / Flow Music, y Claude las monta como escenas a pantalla completa, imágenes superpuestas y música que baja sola cuando hablan.
- 🧭 **Servicios largos**: extrae los mejores momentos de una prédica de 1 hora, los acelera a 1.2x sin cambiar la voz y la cámara digital **sigue al predicador** aunque camine.
- ✨ **Palabras gigantes detrás de la persona** (la recorta con IA local).
- 🖼️ **Gráficos en la palabra exacta**: títulos en papel, collage de fotos, calendario, contador de dinero, tarjetas 01·02·03, cuenta para donar en vidrio transparente, cierre.
- 🔊 **Diseño sonoro**: 8 efectos principales + 6 micro efectos, todos **propios** (sin reclamos de derechos de autor).
- 🎧 **Sonido pro con oídos**: más de 1,100 efectos de cine generados por código (earshot) puestos en el cuadro exacto de cada animación, y Claude **escucha la mezcla** antes de entregar para corregir lo que suene fuera de lugar.
- 🎟️ **Invitaciones 16:9** (`/invitacion`): el video de una persona a cámara (un pastor invitado, un anuncio) se convierte en una pieza de gala: intro con número dorado, rótulo, subtítulos, tarjeta de fecha y cierre con los flyers del evento.
- 🖼️ **Flyers con Google Flow**: 3 conceptos con prompts listos (la foto como ingrediente, el logo se pega después).
- 📱 **CapCut**: Claude te da recetas cortas para tu celular (o lo maneja en CapCut Web si lo pides) para usar su música y sus audios en tendencia.
- 📦 **Entrega**: 2 versiones (con fondo musical suave / sin música para poner una canción en tendencia), portada, 3 ganchos y el texto para publicar.

Todo corre **en tu computadora**: transcripción con Whisper, recorte con MediaPipe y render con Remotion. No pagas APIs extra; solo necesitas tu suscripción de Claude.

---

## ✅ Requisitos
- **Windows 10 u 11** (64 bits), 8 GB de RAM o más (16 GB recomendado) y ~6 GB libres.
- **Claude Code** instalado y con sesión iniciada (app de escritorio o terminal): https://claude.com/claude-code
- Internet durante la instalación.

El instalador pone todo lo demás: Python 3.12, Node.js, FFmpeg, librerías, tipografías, modelo de IA, efectos de sonido y skills.

---

## 🚀 Instalación (10–20 minutos)

**Opción A: con Git**
```powershell
git clone https://github.com/09Humberto21/director-multimedia-claude.git
```
```powershell
cd director-multimedia-claude
```
```powershell
powershell -ExecutionPolicy Bypass -File .\instalar.ps1
```

**Opción B: sin Git**
1. En la página del repositorio: botón verde **Code → Download ZIP**.
2. Descomprime el ZIP (clic derecho → *Extraer todo*).
3. Abre la carpeta, haz **clic derecho en un espacio vacío → "Abrir en Terminal"** y ejecuta:
```powershell
powershell -ExecutionPolicy Bypass -File .\instalar.ps1
```

> Si el instalador dice que instaló Python, Node o FFmpeg y que hay que **cerrar y abrir PowerShell**, hazlo y vuelve a ejecutar el mismo comando. Es normal la primera vez.

**Opciones del instalador**
| Opción | Para qué |
|---|---|
| `-Carpeta "D:\Mi Editor"` | Usar otra carpeta de trabajo (por defecto: `Escritorio\Editor IA`) |
| `-ModeloWhisper small` | Transcripción más rápida en computadoras lentas (por defecto `medium`, más preciso) |
| `-SinSkillsExtra` | No instalar las skills de la comunidad |
| `-ConOidos` | Instala los oídos de earshot para que Claude revise la mezcla (~2.5 GB) |
| `-SinSonidoPro` | No instalar earshot (se usan los efectos clásicos) |

Puedes ejecutarlo de nuevo cuando quieras para **actualizar**: no borra tus proyectos, tu `perfil.md` ni tu `config.json`.

---

## 🎯 Primeros pasos
1. Abre **Claude Code** en la carpeta de trabajo (`Escritorio\Editor IA`).
2. Escribe **`/configurar`**. Claude te pregunta el nombre de tu ministerio o marca, tus líderes, colores, redes y hashtags, y te pide tu logo.
3. Copia un clip de ~3 minutos a la carpeta **`Crudos`**.
4. Escribe **`/clip`**. Claude estudia todo el video, te hace preguntas, te muestra fotogramas de muestra y, cuando apruebes, renderiza y te entrega todo en `Exportados`.

## 🧰 Comandos
| Comando | Qué hace |
|---|---|
| `/configurar` | Configura tu identidad, marca, redes y logo (la primera vez) |
| `/clip` | **Principal.** Potencia un clip de ~3 minutos |
| `/director` | Panel: qué videos y referencias nuevas hay y qué puedes hacer |
| `/predicacion` | De un servicio largo, saca los 3 mejores videos de 2–3 min + micro-clips |
| `/recap` | Resumen dinámico de un servicio o evento |
| `/referencia` | Estudia videos que te gustan (en `Referencia\`) y mejora la plantilla con lo aprendido |
| `/flow` | Lista de tomas y prompts para Google Flow y Flow Music, con los tiempos exactos del video |
| `/invitacion` | Video 16:9 de una persona a cámara con intro dorada, rótulo, fecha y cierre con flyers (pantalla de la iglesia, YouTube, Facebook) |
| `/devocional` | Devocional de ~3 min: guion, teleprompter, consejos de grabación, prompts de Flow, edición y paquete para YouTube |

## 📁 Carpeta de trabajo
```
Editor IA\
├── 00_Marca\        logo.png (ideal: blanco sobre transparente)
├── Crudos\          tus videos originales (nunca se modifican)
├── Referencia\      videos que te inspiran
├── Proyectos\       un proyecto por clip
├── Generados\      lo que generas en Google Flow (una carpeta por proyecto)
├── Biblioteca\SFX\  efectos de sonido (+ micro\)
└── Exportados\      Reels_TikTok_Shorts_9x16\ y YouTube_Facebook_16x9\
```

## 🧠 Cómo sacarle el máximo
Lee **[GUIA_DE_PROMPTS.md](GUIA_DE_PROMPTS.md)**: cómo pedirle las cosas a Claude para obtener resultados de élite.

---

## 🛠️ Problemas comunes
| Problema | Solución |
|---|---|
| `winget` no existe | Instala **App Installer** desde Microsoft Store |
| "no se reconoce python / ffmpeg / node" | Cierra y abre PowerShell (o reinicia) y vuelve a ejecutar `instalar.ps1` |
| La primera transcripción tarda | Descarga el modelo de Whisper (~1.5 GB) una sola vez |
| El render se queda en "Cargando fuentes" | Usa siempre `node render.mjs bloques` (Claude ya lo hace así) |
| El video se ve muy grande en MB | Es intencional (alta calidad). Instagram y TikTok lo comprimen al subirlo |

## 📜 Licencias
El código de este repositorio es **MIT** (ver [LICENSE](LICENSE)). Las tipografías, el modelo de IA y las skills de la comunidad se descargan de sus fuentes originales con sus propias licencias: ver [TERCEROS.md](TERCEROS.md).
**Remotion** es gratis para personas, organizaciones sin fines de lucro y empresas de hasta 3 personas; las empresas más grandes necesitan licencia: https://remotion.dev/license

Hecho con ❤️ y muchos prompts genuinos. *"Todo lo puedo en Cristo que me fortalece"* (Filipenses 4:13).
