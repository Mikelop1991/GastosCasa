# Versión 14 · candidata del 18 de diciembre de 2026

Base de GitHub Pages comprobada en a1613d7, caché v13. La rama mejora/panel no modifica por sí misma la aplicación publicada.

Distribución por categoría, comparación con el mes anterior, últimos apuntes y categorías presentes tres meses seguidos. El informe muestra actividad diaria o mensual y categorías con apuntes en tres meses o más. Los periodos futuros siguen disponibles. En Ajustes se pueden descargar filas ausentes por copia.

## Qué cambia en las tres aplicaciones

Se conservan los formatos de Google Sheets y la cola local. Los identificadores repetidos ya no duplican altas al reproducir la cola. La respuesta abreviada requiere una copia con la misma versión. Si falta, se pide una lectura completa. Ajustes muestra la conexión, avisos de persistencia y versión. No borres datos del navegador si quedan cambios pendientes.

El frontend admite el servidor anterior. Las lecturas POST abreviadas, validación de fechas reales, protección de texto que empieza por igual y conflictos requieren instalar Code.gs. La comparación bajo bloqueo solo cubre operaciones de edición y borrado con fila de origen. No garantiza transacciones entre filas, varias pestañas, ediciones directas en Sheets ni protección de clientes antiguos. Ante conflicto, descarga los rechazados desde Ajustes, contrasta con la hoja y vuelve a aplicar únicamente los cambios que siguen siendo válidos.

## Despliegue privado de Apps Script

1. Sincroniza todos los dispositivos, verifica cero pendientes y descarga copias desde Ajustes. En Google Sheets usa Archivo → Hacer una copia. Guarda en privado el código actual, propiedades del script, activadores, permisos, versión y URL de la implementación. No publiques estos datos.
2. En la copia privada usa Extensiones → Apps Script. Identifica el archivo que contiene doPost y sustituye su contenido por el de `GastosCasa/Code.gs` de esta rama. No dupliques funciones. Trabaja con una copia aislada y filas ficticias, sin activadores ni destinos reales. No ejecutes configurar en producción.
3. Conserva el valor privado de CLAVE_APP o la propiedad CLAVE según la instalación actual. Verifica la pestaña Gastos y el archivo plantilla.xlsx. En una hoja de prueba registra un pago de febrero de un año bisiesto y otro de enero del año siguiente. Comprueba la suma y el Excel de ambos periodos.
4. Prueba en una implementación aislada con un perfil limpio. Usa dos sesiones para leer la misma fila, edita y sincroniza la primera y después intenta guardar la segunda sin refrescar. Comprueba que queda una operación rechazada y que prevalece la primera edición. Prueba también sin red, recuperación de conexión, borrado y recuperación. Si no coincide el recuento de filas, detente y revisa la copia.
5. Tras validar, aplica el mismo cambio en el proyecto original preservando la configuración privada. En Implementar → Gestionar implementaciones → lápiz, selecciona Nueva versión y conserva ejecución, acceso y URL /exec. Verifica lectura desde la app antigua antes de desplegar el frontend. Para publicar fusiona la rama validada en main, comprueba el despliegue de Pages y la versión en Ajustes.

## Reversión y recuperación

Conserva cualquier cola local y las copias descargadas. Para volver al servidor previo selecciona su versión en la misma implementación. Restaura también el código guardado para los activadores. No retires las marcas de correo ya enviado. Para revertir el frontend recupera desde `a1613d7` los archivos web modificados, asigna en sw.js una versión de caché superior a las desplegadas y publica un commit nuevo. Cierra y abre las pestañas tras sincronizar. No borres localStorage.

Si faltan filas, compara por identificador con Papelera si existe y con la copia privada. Ensaya la recuperación primero en una copia. Conserva las columnas y los identificadores, incluidos los códigos comunes de sobre. Restaura solo filas verificadas como ausentes. Comprueba recuentos, totales y sincronización antes de usar el original. Una copia de navegador comparte el riesgo de borrado del perfil.

## Pruebas y dependencias

Ejecuta desde la raíz `node tests/static-check.cjs` y `node tests/fiabilidad.cjs`. Para las pruebas de navegador usa las versiones y los comandos de .github/workflows/fiabilidad.yml con Chromium y WebKit de Playwright. No se necesitan credenciales de Google. Los servicios externos se simulan. Las pruebas no certifican el script desplegado ni Safari físico.

PDF bajo demanda con jsPDF 4.2.1 y AutoTable 5.0.9 (MIT) por jsDelivr, con comprobación SHA-384. Playwright (Apache-2.0) solo se usa para pruebas. Se mantienen los módulos independientes y no se añade infraestructura.
