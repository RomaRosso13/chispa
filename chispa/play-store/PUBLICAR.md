# Cómo publicar Chispa en Google Play

Pasos en orden. Los marcados con 👤 requieren tu cuenta o tu decisión; el resto ya está hecho en el código.

## Ya listo en el proyecto
- Paquete `com.romarosso.chispa`, nombre "Chispa", versión 1.0.0 (`app.json`).
- Perfiles de compilación en `eas.json`: `development`, `preview` (APK para probar) y `production` (AAB para Play, con `versionCode` automático).
- Anuncios integrados (consentimiento, recompensado y banners) con **IDs de prueba**. En producción no se muestran anuncios hasta que pongas tus IDs reales.
- Permisos limpios: internet, notificaciones, vibración e ID de publicidad.
- Política de privacidad y `app-ads.txt` en `/docs` del repositorio.
- Icono, splash, icono de 512 e imagen destacada.

## 1. 👤 Publicar el sitio (política de privacidad)
1. Haz commit y push del repositorio a GitHub.
2. En GitHub: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `/docs`**.
3. Verifica que abra: https://romarosso13.github.io/chispa/privacidad.html

### `app-ads.txt` (para que AdMob pague bien)
Google lo busca en la **raíz** del sitio de desarrollador (no en `/chispa/`):
1. Crea un repositorio público llamado exactamente **`RomaRosso13.github.io`**.
2. Súbele el archivo `docs/app-ads.txt` (ya con tu ID de editor, paso 2) a la raíz y activa Pages.
3. Debe abrir: https://romarosso13.github.io/app-ads.txt
4. En Play Console, el "Sitio web" de la ficha debe ser `https://romarosso13.github.io`.

## 2. 👤 AdMob
1. Crea tu cuenta en https://admob.google.com (con la misma cuenta de Google que Play Console).
2. **Apps → Agregar app → Android →** "¿Está publicada?" **No** (la vinculas a Play después de publicar).
3. Crea dos **bloques de anuncios**: *Recompensado* ("Chispa – Recompensado") y *Banner* ("Chispa – Banner").
4. **Privacidad y mensajería → Reglamentos europeos → Crear mensaje** y publícalo (es el formulario de consentimiento que la app muestra en Europa).
5. Pásame (o pega tú) estos valores:
   - **ID de la app** (`ca-app-pub-…~…`) → `app.json`, plugin `react-native-google-mobile-ads`, `androidAppId`.
   - **IDs de los bloques** (`ca-app-pub-…/…`) → `src/ads/config.ts`, `PRODUCTION_UNITS`.
   - **ID de editor** (`pub-…`) → `docs/app-ads.txt`.

⚠️ Nunca toques los anuncios reales de tu propia app. En desarrollo la app usa anuncios de prueba automáticamente.

## 3. 👤 Compilar el paquete (EAS, en la nube)
En la carpeta `chispa/`:
```bash
npx eas-cli@latest login            # tu cuenta de Expo (gratuita)
npx eas-cli@latest init             # crea el proyecto en Expo y lo vincula
npx eas-cli@latest build -p android --profile production
```
- La primera vez pregunta si genera una **llave de firma (keystore)**: responde **Sí**. EAS la guarda; no la pierdas ni la borres.
- Al terminar te da un enlace para descargar el **`.aab`**.
- Para probar en tu teléfono antes: `--profile preview` genera un `.apk` instalable.

## 4. 👤 Play Console
1. Crea tu cuenta de desarrollador en https://play.google.com/console (pago único de 25 USD y verificación de identidad).
2. **Crear app**: nombre "Chispa: Frases Motivacionales", idioma Español (Latinoamérica), App, Gratis.
3. **Contenido de la app**: llena todo con las respuestas de `FICHA.md` (política de privacidad, anuncios, acceso, clasificación, público objetivo, seguridad de los datos, ID de publicidad).
4. **Ficha principal de Play Store**: textos e imágenes de `FICHA.md` y `assets/store/`, más tus capturas.
5. **Prueba cerrada** (obligatoria para cuentas personales nuevas):
   - Pruebas → Prueba cerrada → crea una pista, sube el `.aab` y agrega **al menos 12 testers** (correos de Gmail).
   - Los testers deben aceptar la invitación e instalar la app; deben mantenerla **14 días seguidos**.
6. Después de los 14 días: **Solicitar acceso a producción**, responde el cuestionario y publica.

La primera subida del `.aab` hazla a mano en Play Console. Después puedes usar `npx eas-cli@latest submit -p android` con una cuenta de servicio de Google.

## 5. Después de publicar
- En AdMob, vincula la app con su ficha de Play.
- Revisa en AdMob que `app-ads.txt` aparezca como verificado (tarda hasta 24 h).
- Para cada actualización: sube `version` en `app.json` (p. ej. 1.0.1), compila con `--profile production` (el `versionCode` sube solo) y súbelo.
