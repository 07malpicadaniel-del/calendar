# Diciembre contigo

Calendario de Adviento con acceso directo. Muestra directamente los 25 días y los tiempos de espera; cada casilla se desbloquea a medianoche (12:00 a. m. hora de Ciudad de México), del 1 al 25 de diciembre de 2026.

## Desarrollo local

Requiere Node.js 24 y npm. No necesita variables de entorno.

```sh
npm ci
npm run dev
```

Abre http://localhost:3000. El reloj del servidor rige incluso en desarrollo y mantiene bloqueadas en el servidor las casillas futuras hasta su fecha de desbloqueo.

## Vercel

Importa el proyecto con el preset Next.js y Node.js 24 y despliega directamente sin variables de entorno. La carpeta `content` contiene material personal y se distribuye desde el servidor de la aplicación; se recomienda mantener el repositorio como privado.

Usa `npm run build` para verificar una compilación antes del despliegue. El estado de los reclamos vive en el navegador de la persona invitada.

## Editar regalos

`content/gifts.json` contiene los 25 regalos en orden. Las cuatro imágenes se sirven desde `content/cN.jpeg` mediante la misma comprobación de horario que el texto.
