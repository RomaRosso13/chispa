# Chispa

Una frase motivacional cada día. App Android hecha con Expo (SDK 58) y Expo Router.

- Frase del día con fondo ilustrado y notificación diaria.
- Racha con niveles, premios, calendario y mapa; recordatorio para no perderla.
- 640 frases en 5 categorías y 96 frases de festividades que salen solas en su fecha.
- Explorar como colección desbloqueable; favoritos, historial y compartir como imagen o texto.
- Modo claro y oscuro. Anuncios de AdMob (recompensado y banners).

## Desarrollo

```bash
npm install
npx expo start              # requiere un development build (no Expo Go: hay módulos nativos)
npm test                    # pruebas (Jest)
npx tsc --noEmit            # tipos
npx expo lint               # lint
```

Development build: `npx eas-cli@latest build -p android --profile development`.

## Estructura

- `src/app/` rutas (Expo Router): pestañas Hoy, Explorar, Racha, Favoritos y Ajustes; onboarding e historial.
- `src/lib/` lógica: frase del día, festividades, racha, notificaciones.
- `src/store/app.ts` estado persistente (Zustand + AsyncStorage).
- `src/ads/` anuncios (IDs en `config.ts`).
- `src/data/` frases (`quotes.json`, `special.json`) y fondos.
- `tools/generar_fondos.py` generador de los fondos originales.
- `play-store/` ficha de la tienda y guía de publicación.
- `../docs/` sitio de GitHub Pages: política de privacidad y `app-ads.txt`.

## Reglas para agregar contenido

Frases y fondos nuevos van **siempre al final** de su archivo. La app guarda un registro de versiones del
contenido para que las frases y fondos de días pasados no cambien.

## Publicar

Ver [`play-store/PUBLICAR.md`](play-store/PUBLICAR.md).
