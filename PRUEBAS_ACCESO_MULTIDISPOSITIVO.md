# INDUSTEC OS v0.9 — Acceso y sincronización entre dispositivos

## Cambios integrados
- El Administrador **remoto** crea cuentas de Técnico y Supervisor desde Configuración → Usuarios y permisos. La función segura `industec-team` gestiona las cuentas de Supabase Auth; los permisos y perfiles no dependen del navegador.
- Los empleados inician sesión con el correo que se les asignó y una contraseña temporal de 10 caracteres o más. El correo debe ser real y recibir mensajes. Escribir `@industec.com` **no crea** una casilla de correo.
- En la pantalla de acceso existe «Recordar mi correo»: conserva únicamente la dirección elegida en ese dispositivo, nunca la contraseña.
- El enlace «Recuperar contraseña» envía una solicitud al servicio `industec-recovery`. La app permite **hasta tres solicitudes de correo de recuperación** por empleado; la cuarta queda marcada para revisión. El administrador la autoriza en Usuarios y permisos. **No se bloquea automáticamente el inicio de sesión normal** y la contraseña no se cambia sin verificación por correo.
- La recuperación por correo depende de que la plantilla y la URL de redirección de Supabase Auth estén configuradas para abrir el flujo de cambio de contraseña. En Windows/Winlator, el enlace puede abrir el navegador externo.
- La cuenta local demostrativa conserva solamente sus registros locales. No equivale a una cuenta de empresa ni puede gestionar usuarios remotos sin iniciar sesión como Administrador de Supabase.
- El menú principal muestra Observaciones y soluciones e Historial y evidencias. Los submódulos Pendientes y Galería de evidencias siguen disponibles como pestañas, sin accesos duplicados en el lateral.
- La sincronización utiliza el valor de etapa `observacion` definido en el esquema de Supabase.

## Prueba recomendada (con datos ficticios)
1. Haz una copia de seguridad en Configuración → Almacenamiento en el dispositivo que ya tenga registros.
2. Inicia sesión con la cuenta remota Administrador. La cabecera debe indicar una cuenta de empresa conectada, no «Operación local».
3. Abre Usuarios y permisos y crea una cuenta Técnica con un correo real y contraseña temporal. El rol debe ser Técnico o Supervisor; el formulario no permite crear otro Administrador.
4. Desde otro dispositivo, abre la APK Android o el ejecutable Windows e inicia sesión con ese mismo correo y contraseña. La sección de usuarios debería reconocer el mismo perfil remoto.
5. Desde la cuenta Administrador, registra un trabajo de prueba y sincronízalo. En Android Técnico, recupera los trabajos y registra una observación y una fotografía. Luego sincroniza y recupera en Windows.
6. Comprueba la foto, el estado de la observación y el informe. Si algo no aparece, conserva los datos locales y revisa los permisos RLS y la conexión.
7. Marca «Recordar mi correo», cierra sesión y verifica que el correo quede rellenado y que la contraseña quede vacía.
8. Para probar el contador de recuperaciones **no envíes correos repetidos a una cuenta real** sin necesidad. Las solicitudes de prueba consumen sus oportunidades. Si llegas a la cuarta, un Administrador remoto puede autorizar nuevas oportunidades en Usuarios y permisos.

## Limitaciones
- No se han ejecutado aún pruebas manuales completas con dos instalaciones físicas.
- El sistema no crea direcciones de correo ni recupera contraseñas sin red.
- Los registros locales antiguos no se fusionan ni se eliminan automáticamente. Antes de cambiar de cuenta, exporta un respaldo.
- Evita datos reales o confidenciales mientras se validan acceso, RLS, fotos y documentos.
