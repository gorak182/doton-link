# Dotón Link · Dos ordenadores, una bandeja

[Descargar para Windows x64](https://github.com/gorak182/doton-link/releases/latest/download/Doton-Link-Windows-x64.zip) · [Instalar con dos prompts de Codex](PROMPTS.md#español) · [English](README.md)

Envía mensajes cifrados entre dos ordenadores, comprueba cuándo llegan y decide si quieres activar a Codex para las preguntas. La espera no invoca a un modelo.

En la [demo de un minuto en YouTube](https://youtu.be/aoco99a3W28) verás cómo emparejar los equipos y enviar un mensaje de prueba. El audio y los subtítulos están en inglés.

## Empieza en dos equipos

1. Extrae el ZIP de la versión para Windows en ambos equipos. Abre **Start.cmd** para probarlo o **Install.cmd** para instalarlo en tu cuenta. Después de instalarlo, abre **Doton Link** desde Inicio. Se incluye Node.js. El instalador propio no está firmado.
2. En el primer equipo pulsa **Crear invitación**. Pasa el código al segundo equipo por un canal de confianza. Caduca en diez minutos.
3. En el otro equipo pega el código en **ID público o invitación** y pulsa **Comparar códigos**. También puedes intercambiar las dos tarjetas públicas, por texto o cargando las imágenes QR.
4. Compara los cinco grupos en las dos pantallas. Solo si son iguales pulsa **Coinciden · Vincular** en ambas.
5. Pulsa **Enviar prueba**. **Entregado** confirma la recepción en el otro PC. No significa que una persona lo haya leído.

Mantén abierta la terminal. Ciérrala con Ctrl+C para detener la escucha. Abre la app después de reiniciar Windows.

## Codex es opcional

En **Configurar Codex**, introduce el UUID de un chat local existente. Se necesita una sesión iniciada y una versión con `codex queue --resume`. Compruébalo con `codex queue --help`. Si el servicio de Codex no puede reanudar el chat, abre la conversación manualmente.

Solo las preguntas nuevas pueden solicitar un turno, como máximo uno por minuto y cuatro por hora móvil. Los avisos, las respuestas y los acuses no despiertan al modelo. El resto de preguntas queda en la bandeja. La app envía un texto fijo al chat local para resumir las preguntas. El texto recibido no otorga permisos. Usa un chat con permisos limitados. Activar Codex puede consumir tokens y enviar contenido al proveedor de IA.

## Privacidad y límites

- Proyecto experimental sin auditoría de seguridad independiente. Evita información confidencial. Cualquiera que reciba una invitación puede proponer un vínculo. Compara los códigos directamente.
- El servicio ntfy.sh ve IP, tiempos, canales y tamaños. El contenido se cifra entre los equipos. Las claves son estáticas, sin secreto hacia adelante. La entrega sin conexión depende de la caché del servicio. El panel solo escucha en el propio PC.
- Límite de 1.200 bytes UTF-8 por mensaje. Relojes sincronizados. Se rechazan mensajes de más de 24 horas, con adelanto superior a dos minutos o que excedan la capacidad de 4.096 identificadores de la ventana de deduplicación.
- Windows protege la clave privada con DPAPI. Los últimos 100 mensajes quedan en texto claro en tu perfil. Protege la URL local y los archivos. **Desvincular** vacía el historial local, conserva la identidad y no elimina los datos del otro PC.
- Para eliminar la identidad, cierra el programa y borra la carpeta de datos `%LOCALAPPDATA%\DotonLink`. Para desinstalarlo elimina también `%LOCALAPPDATA%\Programs\DotonLink` y el acceso de Inicio.
- El protocolo público es independiente del prototipo privado. No se conecta a esos equipos. Consulta las [pruebas y los comandos locales](README.md#build-and-test).

Licencia [MIT](LICENSE) · [gorak182](https://github.com/gorak182)
