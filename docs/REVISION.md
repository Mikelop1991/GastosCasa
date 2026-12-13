# Revisión de Gastos Casa

Base revisada en GitHub · 428a9b63d81ff3816e00e95f2dc8a6c9ee85b053

## Uso diario

El gráfico de la portada suma los pagos y devoluciones de cada uno de los seis meses que terminan en el mes elegido. Al tocar una barra se abre la libreta correspondiente. Se corrige el acceso a Ajustes con cero o varias copias y el ancho del gráfico anual en móviles pequeños.

En escritorio, a partir de 1180 px, la navegación pasa al lateral. Las cantidades del gráfico se redondean a euros. La vista mensual conserva los céntimos. El foco de teclado, el estado de navegación y el movimiento reducido se revisaron junto con la vista móvil.

## Hallazgos y correcciones

* **Prioridad alta.** El arranque convertía el enlace de instalación en una consulta con clave. Se admiten enlaces antiguos y se utiliza el fragmento para instalar. Una visita normal sin parámetros no reconstruye la clave en la barra. Una URL antigua ya enviada al servidor no se puede retirar de registros previos. Tratar el enlace completo como secreto.
* **Prioridad alta.** La sincronización consulta por POST y comprueba la dirección del script. Las respuestas incompletas no confirman toda la cola. Se impide cambiar de destino con operaciones pendientes y se pide confirmación para sustituir una conexión. Las demos guardan en memoria.
* **Prioridad alta.** El código de servidor revisado evita imprimir la clave y protege los textos que empiezan por igual en las filas de datos. Rechaza fechas inexistentes y evita dar el nombre de la hoja sin autenticación. Las filas antiguas se mantienen.
* **Continuidad.** Una actualización en segundo plano evita reconstruir un formulario activo. El navegador recibe un aviso de cierre cuando falla la persistencia de la cola. El trabajador de servicio reserva la copia de inicio para la página de la aplicación y limita los recursos locales a los previstos. La instalación o una recarga con red sigue siendo necesaria para llenar la caché.

## Comprobaciones y límites

Ejecutar desde la raíz con Node 22 o superior. Instalar Playwright 1.58.2 y los motores Chromium y WebKit. Ejecutar `node --test tests/revision.cjs` con MOTOR=chromium y MOTOR=webkit. La prueba intercepta solicitudes y usa filas inventadas. Incluye anchuras de 320, 390, 900 y 1366 px, vista mensual, Ajustes, persistencia, confirmación parcial, fechas, texto de celdas y caché simulada. La integración con Google, la instalación real en iOS y la fidelidad de los informes exportados requieren validación independiente.

## Riesgos pendientes y publicación

1. La clave compartida, las copias y la cola permanecen en almacenamiento local. Las aplicaciones alojadas en rutas del mismo origen comparten ese ámbito. Evitar equipos compartidos. A medio plazo, separar orígenes, revisar dependencias externas y valorar cuentas individuales. Quedan pendientes los conflictos de edición simultánea entre dispositivos y pestañas.
2. Conservar configuración, identificadores, activadores y una copia de la versión desplegada antes de actualizar Apps Script. Validar en una hoja de prueba la lectura, creación, edición, borrado y recuperación y el Excel anual. No reemplazar las propiedades privadas por valores del repositorio.
3. La consulta con operaciones vacías también devuelve datos con el script anterior del repositorio, aunque descarga toda la hoja. El nuevo script permite respuesta abreviada por versión. Mantener temporalmente doGet para clientes antiguos. Revisar la retirada posterior.
4. Publicar la interfaz por separado tras verificar la actualización instalada y la reapertura sin red. Para revertir, restaurar la versión previa de Apps Script y la revisión base de los archivos web con un identificador de caché nuevo. No borrar el almacenamiento de dispositivos con cambios pendientes.
