# ESTUDIANTINA 2026

Web de la estudiantina: 6 cursos (cada uno con su acceso), 10 coordinadores administradores, ranking, noticias, juegos y actividades.
Stack: HTML/CSS/JS sin dependencias de npm · Supabase (Auth, Postgres con RLS, Storage, Realtime) · Netlify · GitHub.

## Estructura
```
src/                 app (index.html, app.js, style.css)
supabase/schema.sql  tablas, relaciones, índices, RLS, triggers, bucket de imágenes
scripts/crear-usuarios.mjs   crea las cuentas de curso y coordinadores (solo local)
build.mjs  serve.mjs  netlify.toml  package.json  .env.example  coordinadores.example.json
```

## 1. Supabase
1. Creá un proyecto en supabase.com.
2. **SQL Editor** → pegá todo `supabase/schema.sql` → Run (una sola vez).
3. **Authentication → Sign In / Providers**: en Email desactivá **Confirm email** y, en la sección de configuración general, desactivá **Allow new users to sign up** (así nadie puede crear cuentas por su cuenta).
4. **Project Settings → API**: copiá *Project URL* y la clave *anon / publishable*. La service_role es secreta: no va en el navegador, ni en Netlify, ni en GitHub.

## 2. Ejecutar en tu computadora (Node 18+)
```
cp .env.example .env        # completá SUPABASE_URL y SUPABASE_ANON_KEY
npm start                   # compila a dist/ y abre http://localhost:8080
```
`npm run build` solo compila. El build se detiene con error si faltan variables o si la clave es service_role.

## 3. Crear las cuentas (6 cursos + 10 coordinadores)
1. `cp coordinadores.example.json coordinadores.json` y completá nombre y email reales de los 10 coordinadores.
2. Creá `.env.local` con `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` (ver `.env.example`).
3. `npm run crear-usuarios`
4. Guardá la tabla de contraseñas que imprime (se generan al azar y no se muestran de nuevo). Las cuentas de curso quedan como `curso1@estudiantina.app` … `curso6@estudiantina.app`; los estudiantes solo eligen su curso y escriben la contraseña.

Cambiar una contraseña: Supabase → Authentication → Users → ⋯ del usuario.

## 4. GitHub
```
git init && git add . && git commit -m "Estudiantina 2026"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/estudiantina-2026.git
git push -u origin main
```
`.gitignore` ya excluye `.env`, `.env.local`, `coordinadores.json` y `dist/`.

## 5. Netlify
1. Add new site → Import from Git → elegí el repositorio.
2. Build command `node build.mjs`, publish directory `dist` (ya están en `netlify.toml`).
3. **Site configuration → Environment variables**: cargá `SUPABASE_URL` y `SUPABASE_ANON_KEY`. **No** cargues la service_role.
4. Deploy. Cada `git push` a `main` vuelve a publicar.

## Seguridad
- Autenticación real de Supabase; contraseñas con hash en Supabase, nunca en el código.
- Todas las tablas tienen RLS: los estudiantes solo leen; solo coordinadores escriben puntos, noticias, juegos, actividades, cursos e imágenes. Las tablas de cuentas solo se modifican con service_role.
- El navegador solo recibe la clave anon, que es pública por diseño.
- Cada cambio queda en `auditoria` (quién, cuándo, qué).
