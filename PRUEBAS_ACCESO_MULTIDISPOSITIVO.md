# INDUSTEC OS v0.9 — Pruebas de acceso por usuario interno

## Diseño definitivo de cuentas
- La **cuenta madre Administrador** continúa con su **correo real** registrado en Supabase Auth.
- El Administrador crea cuentas de Supervisor y Técnico desde **Configuración → Usuarios y permisos**.
- Cada empleado tiene **usuario interno** `nombre@industec.com` (identificador ficticio, **NO un buzón de correo**), **contraseña temporal** de mínimo diez caracteres, y **correo real** para recuperación.
- El servidor guarda el alias en `public.employee_logins`, sin acceso directo desde aplicaciones. La función `industec-login` busca su correo real en el servidor y valida la contraseña mediante Supabase Auth; solo entonces entrega la sesión. La cuenta sigue vinculada al mismo UUID y permisos del empleado en PC y Android.
- En la pantalla de acceso se puede **recordar el usuario** sin guardar la contraseña. El administrador sigue entrando con su correo real.
- **Recuperación**: el trabajador escribe su usuario interno; el sistema envía las instrucciones a su correo real. Hasta tres solicitudes; a la cuarta, el Administrador debe autorizar nuevas solicitudes desde Usuarios y permisos. No se bloquea por ello el ingreso normal.
- No se generan dominios ni buzones de correo al crear trabajadores. El correo real debe pertenecer al trabajador.

## Pruebas de aceptación (usar datos ficticios)
1. Haz respaldo local en Configuración → Almacenamiento antes de instalar otra versión.
2. Ingresa a la versión Windows con el correo real del Administrador, no con `admin/1234`. La cabecera debe mostrar **cuenta de empresa**, no **Operación local**.
3. Abre Usuarios y permisos, registra Técnico: nombre, usuario interno `tecnico.prueba@industec.com`, correo real de recuperación y contraseña temporal segura. Comprueba que aparece en la lista con rol Técnico.
4. Cierra sesión y entra con `tecnico.prueba@industec.com` y contraseña en la APK Android. Repite en Windows; debe mostrarse el mismo perfil.
5. Verifica permisos: Técnico no puede crear Administradores, gestionar empleados ni consultar costos; Supervisor y Administrador conservan sus capacidades.
6. Desde Administrador, crea una visita de prueba en Windows y sincronízala. Desde Técnico en Android, recupera el trabajo, documenta una foto y una observación; sincroniza y verifica la información en Windows.
7. Desde una segunda cuenta de Técnico, recupera la observación, registra la solución con fotografías y sincroniza. Comprueba que la primera cuenta vea la solución y que la galería distinga las fotos del hallazgo de las fotos posteriores a la corrección.
8. Activa **Recordar mi usuario**. Al cerrar sesión debe mantenerse solo el identificador, no la contraseña.
9. Verifica la recuperación con un **correo propio de prueba**. El enlace recibido debe permitir cambiar contraseña, y desde la cuarta solicitud el administrador debe poder autorizar nuevas recuperaciones. No abuses de envíos: existen límites de correo del proveedor.
10. Prueba sin conexión: comprueba que la información local se conserva y aparece como pendiente de sincronización. Reconecta y verifica antes de eliminar nada.

## Límites importantes
- El código y las funciones están implementados, pero **no hay validación manual completa** de inicio por alias en Windows y Android, ni de entrega/consumo de correos de recuperación.
- La recuperación por enlace requiere configurar correctamente en Supabase Auth la URL de redirección y el destino que completa el restablecimiento. Confirmar en prueba real antes de usar.
- La sincronización puede depender de la conexión y de qué registros ya se hayan enviado o recuperado: no reemplaza todavía un motor offline robusto de conflictos.
- La contraseña local `admin/1234` es solo una demostración por dispositivo; **nunca** se debe utilizar para datos operativos sensibles.
- No registrar información de clientes reales hasta que se hayan aprobado las pruebas de privacidad, permisos, informes y respaldo.
