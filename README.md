# Inventario ESPOCH

Aplicación con Next.js 16, React 19, PostgreSQL/Drizzle, Better Auth,
almacenamiento compatible con S3 y correo mediante Resend.

## Ejecutar con Docker (producción)

Requisitos: Docker Engine y Docker Compose v2. En Windows puedes instalar
Docker Desktop y usar contenedores Linux. Comprueba la instalación:

```sh
docker --version
docker compose version
```

### 1. Preparar las variables

Desde la raíz del repositorio, copia el ejemplo **solo si todavía no tienes `.env`**.

PowerShell:

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Linux/macOS:

```sh
test -f .env || cp .env.example .env
```

Edita `.env` y completa las credenciales de PostgreSQL, S3 y Resend.
Puedes generar `BETTER_AUTH_SECRET` sin instalar Node localmente:

```sh
docker run --rm node:24-bookworm-slim node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

- Configura `NEXT_PUBLIC_BETTER_AUTH_URL`, `BETTER_AUTH_URL` y
  `BETTER_AUTH_BASE_URL` con el origen público de la app, por ejemplo
  `https://inventario.example.com`. Better Auth utiliza `BETTER_AUTH_URL`;
  otros módulos del proyecto usan `BETTER_AUTH_BASE_URL`.
- Para probar Docker localmente, usa `http://localhost:3001` en las tres variables.
  Si cambias `APP_PORT`, actualiza también esas URLs.
- PostgreSQL debe estar disponible y tener el esquema de la app instalado.
  La conexión actual requiere SSL. Compose utiliza tus servicios externos;
  no crea una base de datos ni ejecuta migraciones automáticamente.
- Prepara los buckets `items`, `documents` y `assets` con sus permisos.
- Dentro del contenedor, `localhost` apunta al propio contenedor. Para un
  servicio del equipo anfitrión en Docker Desktop usa `host.docker.internal`.
  Para servicios remotos utiliza sus dominios accesibles desde Docker.
- `.env` se excluye de Git y del contexto de construcción. Las credenciales
  se suministran al arrancar el contenedor, no se copian a la imagen.

### 2. Construir y arrancar

```sh
docker compose up -d --build
docker compose ps
docker compose logs -f app
```

Abre <http://localhost:3001> (o el dominio/puerto configurado).
Compose publica el puerto **3001** del servidor hacia el **3000** del contenedor,
para evitar el conflicto con Dokploy en el puerto 3000.
Si accedes desde otro equipo, configura las tres URLs de autenticación con
`http://IP_DEL_SERVIDOR:3001` o con tu dominio HTTPS antes de construir.
La primera construcción necesita acceso a npm y Google Fonts.

La imagen usa Node.js 24 LTS, instalación reproducible con `npm ci`,
compilación multietapa, salida standalone y un usuario sin privilegios.
El healthcheck comprueba la página `/login`; no verifica PostgreSQL, S3 ni correo.

### 3. Actualizar o detener

Tras descargar cambios del repositorio:

```sh
git pull
docker compose up -d --build
```

`NEXT_PUBLIC_BETTER_AUTH_URL` queda incorporada al JavaScript durante el build:
si cambia, reconstruye la imagen. Para aplicar únicamente cambios a secretos
o variables de servidor:

```sh
docker compose up -d --force-recreate
```

Para detener y eliminar los contenedores de Compose:

```sh
docker compose down
```

En un servidor público, configura HTTPS y un proxy inverso en tu plataforma
de despliegue con las URLs anteriores apuntando al dominio definitivo.

## Construir y ejecutar sin Compose

También puedes usar Docker directamente. Sustituye la URL por tu origen público:

```sh
docker build --build-arg NEXT_PUBLIC_BETTER_AUTH_URL=http://localhost:3001 -t inventario-espoch:latest .
docker run -d --name inventario-espoch --init --restart unless-stopped --env-file .env -p 3001:3000 inventario-espoch:latest
docker logs -f inventario-espoch
```

## Desarrollo local

Con Node.js 24 y `.env` configurado:

```sh
npm ci
npm run dev
```

Para comprobar el código y compilar:

```sh
npm run lint
npm run build
```

La salida standalone se ejecuta mediante `node server.js` dentro de la imagen;
el `Dockerfile` copia también `public` y `.next/static` para servir los recursos.

## Subir los cambios a GitHub

Revisa los cambios y añade los archivos de dockerización:

```sh
git status
git diff
git add Dockerfile .dockerignore compose.yaml .env.example .gitignore next.config.ts README.md
git commit -m "Add Docker deployment for Next.js app"
git push
```

## Documentación oficial consultada

- [Next.js: despliegue con Docker](https://nextjs.org/docs/app/getting-started/deploying#docker)
- [Next.js: output standalone](https://nextjs.org/docs/app/api-reference/config/next-config-js/output)
- [Next.js: self-hosting y variables de entorno](https://nextjs.org/docs/app/guides/self-hosting)
- [Ejemplo Docker de Next.js 16.1.6](https://github.com/vercel/next.js/tree/v16.1.6/examples/with-docker)
