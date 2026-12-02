# Diciembre contigo

Calendario de Adviento con acceso directo. Cada casilla se desbloquea a las 12:00 p. m. de Ciudad de México, del 1 al 25 de diciembre de 2026, con contador en vivo hacia el siguiente regalo.

## Desarrollo local

Requiere Node.js 24 y npm. No necesita variables de entorno para funcionar en modo normal.

```sh
npm ci
npm run dev
```

Abre http://localhost:3000. El reloj del servidor rige incluso en desarrollo y bloquea en el servidor las casillas futuras hasta su fecha y hora de desbloqueo.

## Vista previa privada (opcional)

Si quieres revisar los 25 regalos antes de su fecha, configura `ADVENT_PREVIEW_CODE` (y opcionalmente `ADVENT_SESSION_SECRET`) en `.env.local` o en Vercel y abre `/?vista-previa`. Los reclamos de prueba se guardan en el navegador de forma independiente del progreso real. Usa «Salir de vista previa» para volver al calendario normal.

## Vercel

Importa el proyecto con el preset Next.js y Node.js 24 y despliega directamente: la persona destinataria puede entrar de inmediato sin configurar variables de entorno. La carpeta `content` contiene material personal y se distribuye desde el servidor de la aplicación; se recomienda mantener el repositorio como privado.

Usa `npm run build` para verificar una compilación antes del despliegue. El estado de los reclamos vive en el navegador de la persona invitada.

## Editar regalos

`content/gifts.json` contiene los 25 regalos en orden. Las cuatro imágenes se sirven desde `content/cN.jpeg` mediante la misma comprobación de horario que el texto.
