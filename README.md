# Sistema para Empresa - Base contable profesional

Base inicial de una aplicación web empresarial orientada a contabilidad, control interno y trazabilidad.

## Incluye en esta fase
- Monorepo con frontend y backend
- Backend Express + TypeScript
- Frontend React + Vite + TypeScript
- PostgreSQL + Prisma
- Autenticación JWT
- Roles y permisos base
- Bitácora de auditoría
- Multiempresa básico
- Catálogo de cuentas
- Períodos contables
- Asientos contables
- Docker Compose para desarrollo

## Estructura
- `apps/api`: API REST
- `apps/web`: Panel web
- `infra`: contenedores y proxy
- `docs`: documentación funcional y técnica

## Arranque rápido
1. Copia `.env.example` a `.env`
2. Ejecuta `docker compose up -d db`
3. Ejecuta `npm install`
4. Ejecuta `npm run prisma:generate`
5. Ejecuta `npm run prisma:migrate`
6. Ejecuta `npm run prisma:seed`
7. Ejecuta `npm run dev`

## Credenciales demo
- Usuario: `admin@empresa.com`
- Contraseña: `Cambiar123*`

## Próximas fases
- Cuentas por cobrar
- Cuentas por pagar
- Bancos y conciliación
- Inventario
- Activos fijos
- Facturación y DTE
- Reportería financiera avanzada
