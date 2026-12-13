# Oscar Arenas

Sitio web de presentación y registro de personas interesadas en los servicios de Oscar Arenas.

## Tecnologías

- HTML5, CSS3 y JavaScript.
- Supabase Auth para el acceso administrativo.
- Supabase Edge Functions para recibir registros públicos y atender el panel.
- PostgreSQL de Supabase para almacenar los registros.

## Configuración de Supabase

1. En tu proyecto de Supabase, ejecuta el SQL de `supabase/migrations/20261213000000_create_registros.sql`.
2. En `js/supabase-config.js`, configura la URL del proyecto y su clave pública anon/publishable. Esa clave puede estar en el navegador; nunca pongas allí la clave `service_role`.
3. Crea en Supabase Auth el usuario que administrará el panel. Añade su correo a `ADMIN_EMAILS` en los secretos de Edge Functions.
4. Desde la raíz del proyecto, despliega `supabase functions deploy registro` y `supabase functions deploy admin-users`.
5. Publica los archivos estáticos del sitio. La página principal contiene el formulario público y `admin.html` contiene el panel privado.

La función `registro` es pública y exige la aceptación de privacidad. `admin-users` exige una sesión válida de Supabase Auth y el correo debe estar en `ADMIN_EMAILS`. Las tablas tienen RLS activado y no ofrecen acceso directo a usuarios anónimos o autenticados; las funciones usan la clave de servidor, que permanece en Supabase.

## Uso

- Las personas pueden registrarse desde el panel de la página de inicio.
- El administrador inicia sesión en `admin.html` para consultar y agregar registros.
- El alta manual también exige confirmar que existe autorización para tratar los datos.

