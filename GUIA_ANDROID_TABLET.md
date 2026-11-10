# INDUSTEC OS v0.9 — APK desde una tablet Android

Este ZIP es el **proyecto fuente listo para compilar**, NO un APK ya compilado.

## Desde la tablet
1. En GitHub crea un repositorio privado nuevo, por ejemplo `industec-os-android-beta`.
2. Sube los archivos y carpetas de este ZIP a la **raíz** del repositorio, incluida la carpeta oculta `.github/workflows/`. Si GitHub móvil no permite subir carpetas, usa Code Studio para preparar el repositorio y GitHub web en modo escritorio o un cliente Git compatible para hacer commit/push.
3. En GitHub abre **Actions** → **Compilar INDUSTEC OS Android Beta** → **Run workflow** (si no inicia automáticamente al subir a `main`).
4. Espera a que la ejecución termine con marca verde. En la ejecución, sección **Artifacts**, descarga `INDUSTEC-OS-v0.9-Android-Beta`.
5. Descomprime el artifact descargado; dentro estará `app-debug.apk`. Instálalo en Android permitiendo la instalación desde la aplicación con la que lo abras, solo si confías en el archivo.
6. Abre INDUSTEC OS e inicia sesión en Supabase desde Configuración → Almacenamiento. La configuración de localhost no se transfiere al APK: introduce la URL del proyecto y la clave pública (publishable/anon) otra vez. **Nunca uses service_role ni claves secretas**.

## Limitaciones de esta beta
- Requiere internet para Supabase.
- La sincronización manual solo cubre Programación y Registro Técnico, no fotografías ni informes.
- No se han borrado datos de prueba de tu tablet ni de la nube.
- El APK es de depuración, no firmado para publicar en Play Store.
- Las funciones que abren ventanas de impresión o descargan archivos podrían necesitar ajustes Android.
- El APK tiene almacenamiento local propio, separado del Chrome de la tablet.

Si falla Actions, abre la ejecución, revisa el primer error rojo y comparte una captura para corregirlo.
