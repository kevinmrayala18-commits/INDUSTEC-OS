# INDUSTEC OS v0.9 Beta — primera prueba de sincronización

Esta es una versión de prueba. No es aún una migración completa a Supabase.

1. Sirve la carpeta mediante localhost en Chrome (no mediante file://).
2. Abre Configuración > Almacenamiento, verifica URL y clave pública, inicia sesión en Supabase Auth.
3. Pulsa «Exportar respaldo local (JSON)» antes de cualquier prueba.
4. Crea una programación y un registro técnico vinculado.
5. En Configuración > Almacenamiento, pulsa «Enviar trabajos a Supabase».
6. Comprueba que aparezcan en Supabase, tablas public.jobs y public.job_entries.
7. Para probar la recuperación, usa un perfil de Chrome nuevo con la misma URL y configuración de Supabase. Inicia sesión y pulsa «Recuperar trabajos de Supabase».

## Límites de esta prueba
- El envío es manual, no automático ni en tiempo real.
- Envía programaciones y registros técnicos existentes al pulsar el botón; no actualiza entradas previamente enviadas.
- No envía todavía observaciones, soluciones, fotos, borradores ni informes.
- No borra los datos de prueba ni los registros locales existentes.
- Los registros recuperados se agregan si su ID local aún no existe; no sobrescriben datos locales.
- Los IDs de sincronización se guardan en el navegador de origen; antes de cambiar de navegador, recupera los trabajos de la nube para reestablecerlos.
- Para evitar duplicados entre navegadores, no envíes el mismo trabajo antiguo desde dos navegadores distintos antes de recuperarlo.
- La sesión Supabase se mantiene solo mientras esté abierta la página. Vuelve a iniciar sesión si recargas.
- Solo el Administrador puede crear trabajos en la nube con las políticas actuales.
- Usa datos ficticios hasta verificar seguridad y funcionamiento. La versión no está lista para operación empresarial.
