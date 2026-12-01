# Créditos de los fondos

Los 120 fondos (`bg001.webp` a `bg120.webp`) son **originales**: se generaron por código con
[`tools/generar_fondos.py`](../../tools/generar_fondos.py). No usan fotos, ilustraciones ni recursos
de terceros, así que no requieren atribución ni licencia externa.

- `bg001`–`bg040`: primera versión del generador (no regenerar, para no cambiar su apariencia).
- `bg041`–`bg120`: versión actual. Se reproducen exactamente con
  `python tools/generar_fondos.py --desde 41 --hasta 120` (requiere Pillow y NumPy).

Motivos: noche estrellada con luna, bosque de pinos, lago con reflejo, rayos de luz, dunas con sol,
montañas, atardecer en el mar, aurora, colinas, olas, nubes, bokeh, aro de luz y resplandor.

Para agregar más: genera a partir del siguiente número, agrégalos **al final** de
`src/data/images.ts` (el registro de contenido evita que cambien los fondos de días pasados).

Si agregas imágenes de otras fuentes, anótalas aquí (archivo, autor, URL, licencia y fecha de descarga).
