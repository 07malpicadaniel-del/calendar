# Diciembre contigo

Calendario de Adviento para una invitada. Cada casilla se desbloquea a las 12:00 p. m. de Ciudad de México, del 1 al 25 de diciembre de 2026.

## Desarrollo local

Requiere Node.js 24 y npm. Crea `.env.local` a partir de `.env.example` si todavía no existe. Usa dos valores aleatorios e independientes. `ADVENT_ACCESS_CODE` es el código que compartirás junto con la URL, y `ADVENT_SESSION_SECRET` se queda en el servidor. Puedes generar cada valor con `openssl rand -hex 24`.

```sh
npm ci
npm run dev
```

Abre http://localhost:3000. El reloj del servidor rige incluso en desarrollo.

## Vista previa

Configura `ADVENT_PREVIEW_CODE` con un código distinto al de invitación. Introdúcelo en el mismo formulario para abrir la vista previa con las 25 casillas disponibles. En la vista previa puedes reclamar cualquier regalo y volverlo a abrir para revisar su aspecto. Los reclamos de prueba se guardan en el navegador de forma independiente del progreso de la invitada. Usa «Volver al inicio» desde cualquiera de los modos para cerrar la sesión e introducir otro código.

## Vercel

Importa el proyecto desde un repositorio privado con el preset Next.js y Node.js 24. Configura `ADVENT_ACCESS_CODE`, `ADVENT_SESSION_SECRET` y `ADVENT_PREVIEW_CODE` para Production y, si quieres probar un despliegue previo, también para Preview. Despliega y comparte la URL y el código de invitación. La carpeta `content` contiene material personal y se distribuye solo en el servidor de la aplicación. Conserva el repositorio como privado.

Introduce en Vercel los valores de las variables sin comillas y usa códigos distintos para invitación y vista previa. El archivo `.env.local` solo configura esta copia del proyecto. Después de corregir las variables, crea un nuevo despliegue de Production y prueba ambos códigos en el dominio principal. «Ese código no coincide» indica que el despliegue no reconoce el valor. «El calendario todavía no está configurado» indica que falta el código de invitación o el secreto de sesión.

Usa `npm run build` para verificar una compilación antes del despliegue. El estado de los reclamos vive en el navegador de la persona invitada.

## Editar regalos

`content/gifts.json` contiene los 25 regalos en orden. Las cuatro imágenes se sirven desde `content/cN.jpeg` mediante la misma comprobación de acceso y horario que el texto.
