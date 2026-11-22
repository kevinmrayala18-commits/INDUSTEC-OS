# INDUSTEC OS v0.9 Beta — protocolo de pruebas de sincronización

Esta versión conserva el guardado local como primera operación. Cuando existe una sesión de empresa, intenta enviar los cambios a Supabase después de guardar; también permite sincronizar manualmente desde Configuración → Almacenamiento.

## Preparación
1. Utiliza cuentas y datos ficticios durante estas pruebas.
2. En Configuración → Almacenamiento, verifica que la cuenta esté conectada a la organización INDUSTEC.
3. Pulsa «Exportar respaldo local (JSON)» antes de instalar otra versión o cambiar de dispositivo.
4. Comprueba que los dispositivos usen la misma versión de la aplicación y la misma organización de Supabase.

## Prueba funcional
1. Con la cuenta Administrador, crea una programación y asigna un responsable.
2. En el dispositivo del técnico, recupera los trabajos de la nube.
3. Crea un Registro Técnico vinculado a la programación y adjunta fotografías con descripciones individuales.
4. Registra una observación y adjunta una fotografía del hallazgo.
5. Desde otra cuenta autorizada, recupera el trabajo y registra la solución de esa observación, con su descripción y fotografías posteriores.
6. Sincroniza y vuelve a recuperar los datos en ambos dispositivos.
7. Comprueba que el historial mantenga diferenciadas la programación, el Registro Técnico, la observación, la solución y sus fotografías.
8. Guarda un informe técnico, sincroniza el borrador y comprueba que aparezca al recuperar el mismo registro en otro dispositivo.
9. Prueba el modo sin conexión: crea un registro ficticio, cierra la conexión, confirma que permanece guardado localmente y sincronízalo al reconectar.

## Qué sincroniza actualmente
- Programaciones y sus datos de planificación.
- Registros técnicos vinculados a una programación.
- Observaciones como etapas independientes.
- Soluciones como etapas separadas; esto permite que otro técnico registre el cierre sin modificar la observación creada por otra persona.
- Fotografías del Registro Técnico, de la observación y de la solución, conservando su vínculo y descripción.
- Borradores HTML del informe técnico.
- Documentos PDF/DOCX adjuntos, cuando se cargan desde el módulo documental, se almacenan en el bucket privado de informes.

## Límites que todavía deben validarse
- La sincronización no es una colaboración en tiempo real: se ejecuta al guardar o mediante el botón de sincronización; no sustituye una cola offline con resolución completa de conflictos.
- Las programaciones y registros existentes se agregan al dispositivo si no existen; no se deben editar simultáneamente en varios equipos sin una prueba de conflictos.
- Los PDF/DOCX almacenados en Storage no se descargan automáticamente al recuperar un registro; el borrador HTML sí puede recuperarse.
- La creación de trabajos en la nube está restringida al Administrador por las políticas actuales. Técnicos y Supervisores trabajan sobre programaciones disponibles en la organización.
- La sincronización de fotos depende de los permisos del bucket privado y de una conexión estable.
- La sesión automática persistente en Android requiere la APK con almacenamiento seguro; en navegador/Windows puede ser necesario iniciar sesión nuevamente.
- Los registros locales no se eliminan al sincronizar ni al recuperar información.

**No utilizar información de clientes reales hasta completar las pruebas de acceso por alias, permisos, sincronización cruzada, fotografías, recuperación de contraseña e informes impresos.**
