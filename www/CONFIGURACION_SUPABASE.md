# INDUSTEC OS v0.8 — Instalación y conexión real

## 1. Crear proyecto
1. Abre https://supabase.com/dashboard y crea un proyecto **INDUSTEC OS**. Conserva la contraseña de la base de datos fuera de Code Studio.
2. En **SQL Editor**, ejecuta `supabase/schema.sql` y luego `supabase/providers.sql`.
3. En **Authentication > Users**, crea manualmente tu primer usuario administrador con correo y contraseña. En producción, deshabilita el registro público si las cuentas serán creadas solo por el administrador.
4. En **SQL Editor**, ejecuta estas consultas **por separado**:

```sql
insert into public.organizations (name) values ('INDUSTRIAL TECHNOLOGY AJ E.I.R.L.') returning id;
```

Guarda el `id` que devuelve. Busca el UUID del usuario creado en Authentication > Users. Sustituye los UUID en:

```sql
insert into public.profiles (id, organization_id, full_name, role)
values ('UUID_DEL_USUARIO_AUTH', 'UUID_DE_LA_ORGANIZACION', 'Administrador principal', 'Administrador');
```

5. En **Project Settings > API** (la ubicación puede variar), copia la **Project URL** y la **publishable key** (o `anon` legacy). **Nunca copies `service_role`, `sb_secret_...` ni la contraseña de la base de datos a la app.**

## 2. Probar en Code Studio
1. Abre `index.html` con el resto de archivos en la misma carpeta.
2. Ingresa a INDUSTEC OS con el usuario de demostración `admin` y clave `1234` (solo acceso local a la interfaz; **NO es la cuenta de Supabase**).
3. En el engranaje > **Almacenamiento**, pega Project URL y clave pública, y pulsa **Guardar configuración**.
4. En **Acceso a Supabase Auth**, ingresa el correo y contraseña que creaste en Authentication > Users. Pulsa **Conectar cuenta**, luego **Probar conexión**.
5. Abre la pestaña **Proveedores**, registra un proveedor y comprueba su aparición en **Table Editor > suppliers**. Abre y verifica un enlace `https://...`.
6. Prueba cerrar sesión remota: no podrás seguir consultando proveedores hasta autenticarte nuevamente.

## 3. Alcance actual (importante)
- **Conectado a Supabase:** Auth remoto para módulo Proveedores; PostgreSQL con RLS para proveedores y organización.
- **Preparado en SQL, pero aún no integrado en la interfaz:** tablas de trabajos, entradas, informes y evidencias.
- **Aún local:** inicio de sesión principal, permisos locales, programaciones, informes y fotos. No existe sincronización automática ni resolución de conflictos entre dispositivos.
- **Storage:** se crea el bucket privado `industec-evidencias`, pero **todavía no hay subida ni políticas de objetos**. No subir documentos confidenciales hasta implementar las políticas y la interfaz.
- **Sesión remota:** se conserva solo mientras está abierta la página; al recargar hay que volver a iniciar sesión.
- **Administración de usuarios Supabase:** el botón local de crear usuario sigue siendo demostrativo. Para crear cuentas remotas se requiere una función de servidor con autorización de administrador; **no** se deben crear desde el navegador con una clave secreta.

## 4. Copias y seguridad
- Exporta un respaldo local antes de sustituir la carpeta del proyecto.
- La clave `admin/1234` es exclusivamente demostrativa; no uses datos reales sensibles en ese modo.
- Las políticas RLS limitan proveedores por organización y solo permiten escritura al administrador.
- El respaldo JSON exporta datos locales, no hace una copia de la base de datos Supabase.

## 5. Próximas fases
1. Migrar login principal a Supabase Auth y reemplazar usuarios locales por perfiles reales.
2. Función segura de servidor para que el administrador cree usuarios y asigne roles.
3. Migración de Programación, Registro Técnico, Observaciones, Solución e Historial.
4. Subida segura de fotografías a Storage, políticas por organización, y editor de informes conectado.
5. IndexedDB, cola de cambios y sincronización offline con control de conflictos.
