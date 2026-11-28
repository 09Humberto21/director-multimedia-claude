# Diseño premium para video: de UI/UX de lujo a Reels del Reino
*(Aprobado por el usuario el 28-nov-2026: "Opción A · Reino Editorial". Referencias en `Editor IA\Referencia\08_Diseno_Premium\`.)*

## Por qué lo "premium" se ve premium (lo que enseñan las referencias)
1. **Calma y espacio negativo.** Un solo protagonista por momento; nada grita. (net.pilot: un objeto que se transforma y una tipografía pequeña.)
2. **Tipografía editorial.** Serif display grande (Instrument Serif) + etiquetas pequeñas en mayúsculas muy espaciadas (Inter 500, tracking 7) + cursiva para el matiz. Números en serif fina, no en sans gruesa de color.
3. **Materiales finos.** Vidrio esmerilado con filo de 1 px y brillo interior; sombras grandes y suaves. Nada de contornos gruesos ni cajas de colores planos.
4. **Movimiento con física.** Desaceleración expo (`cubic-bezier(0.16,1,0.3,1)`), entrada con desenfoque y leve subida; **sin rebotes** salvo que haya un gesto con impulso (apple-design, animate-expo).
5. **Coreografía (choreograph).** Una sola entrada por contenedor; el escalonado nunca uniforme (100–150 ms en momentos de marca); la salida es más corta y simultánea; entra y sale por el mismo camino.
6. **Un solo sistema (taste-skill).** Un estilo de tarjeta, un radio, una paleta y una jerarquía en todo el video. Las 4 partes de una serie se ven idénticas en estructura.
7. **El contenido manda (impeccable, modo "Persuadir").** Antes de decorar: ¿qué debe entender alguien que NUNCA ha ido a la iglesia? Lo interno (chistes de casa, nombres de hermanos, quejas sobre herramientas) se corta.

## El sistema "Reino Editorial" en la plantilla (`guion.estilo_visual`)
- `"editorial"` (**por defecto, aprobado**): perla y champán sobre velo oscuro arriba; serif editorial; vidrio esmerilado.
- `"cine"`: tráiler de película; franjas de cine, grado cálido, mayúsculas finas y espaciadas, oro metálico.
- `"split"`: panel crema arriba con el contenido y el predicador en un marco redondeado abajo (estilo creadores de UI).

Componentes (ver GUIA.md): `titular`, `numero`, `vidrio`, `cita` + `escena` y `superpuesta` de Flow.
**Reglas:**
- Los textos grandes van **ARRIBA** de la persona. Nunca detrás ni sobre la cara. Usa `anclas` 0.6 en esos tramos.
- Máximo **un** gráfico a la vez. Entre gráficos, deja respirar al predicador.
- Acentos de subtítulos en `champan`. No uses naranja ni verde ni amarillo saturado.
- Etiqueta de serie arriba en el primer gráfico: `NOMBRE DE LA SERIE · 01`.
- Versículos en `cita`, con la versión (RVR1960, NBLA o TLA) en la etiqueta.
- **Siempre manda una previa en fotos antes del render** y, cuando el usuario pida algo nuevo, **3 opciones distintas**.

## Skills instaladas para consultar (en `~/.claude/skills`)
- `taste-skill`, `impeccable`, `ui-ux-pro-max`, `design-system`, `interface-design`: dirección de arte, jerarquía y sistemas.
- `apple-design`, `animate-expo`, `choreograph`, `animation-vocabulary`, `emil-design-eng`, `learn-taste`: movimiento y gusto.

Son para web: **tradúcelas** a video (pantalla 1080×1920, sin hover ni clics). Lo que se transfiere es la jerarquía, el espacio, los materiales, la tipografía y el movimiento.
