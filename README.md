# VerifiQ – SuperTanques (frontend)

Tecnología IoT para un uso eficiente del agua. Plataforma de **monitoreo** (no controla bombas).

## 1. Probarlo en tu computador (modo demostración)
1. Instala Node.js (versión LTS) desde nodejs.org.
2. En esta carpeta abre una terminal y ejecuta:
   ```
   npm install
   npm run dev
   ```
3. Abre la dirección que aparece (http://localhost:5173). Sin configurar Supabase verás el **modo demostración** (datos ficticios, con aviso visible).

## 2. Conectarlo a datos reales (Supabase)
1. Crea un proyecto en supabase.com.
2. En **SQL Editor** pega y ejecuta el contenido de `supabase.sql`.
3. En **Authentication > Users** crea tu usuario (correo y contraseña). En **Authentication > Providers > Email** desactiva "Allow new users to sign up".
4. Copia `.env.example` como `.env` y pon la URL y la clave **anon** de tu proyecto (Project Settings > API). Nunca uses la `service_role`.
5. Reinicia `npm run dev`. Inicia sesión con tu usuario.
6. El firmware envía a `/rest/v1/lecturas` con la misma URL y clave anon. El `tanque_id` debe coincidir con el de Configuración (por defecto `tanque_1`).

## 3. Publicarlo en Netlify
1. Sube esta carpeta a un repositorio de GitHub (sin `.env`).
2. En Netlify: Add new site > Import from Git. Build: `npm run build`, publicar: `dist` (ya está en `netlify.toml`).
3. En Site configuration > Environment variables agrega `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
4. Abre el enlace en el teléfono y usa "Agregar a pantalla de inicio" para instalarla como app.

## Logo
Coloca tu logo VerifiQ como `public/logo.png` y aparecerá en la parte superior izquierda.

## Estructura
- `src/state.tsx`: sesión, configuración, lecturas en tiempo real e historial.
- `src/lib/util.ts`: cálculos (litros, estados, alertas) y datos de demostración.
- `src/components/`: tablero, tanque, páginas y elementos de interfaz.
- `supabase.sql`: tablas, seguridad (RLS), tiempo real y función de historial.
