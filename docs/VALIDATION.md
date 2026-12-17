# Registro de validación

Entorno: Node.js 24, Linux. Pruebas unitarias y de integración con un ADB simulado; 11/11 correctas. Comandos de pruebas: `npm test`. No se enviaron comandos a un teléfono real.

Casos: autorización/transporte, entradas inválidas, puertos, parsing, reconciliación de inventario, categorías, minimización de exportación, caracteres de control, selección de permisos, interfaz de auditoría, subproceso simulado y no sobrescritura de archivo. La integración simulada comprueba que únicamente se emiten comandos de consulta autorizados por el código.

No se realizó pentest, auditoría de un tercero, escaneo CVE de Node.js/ADB, prueba de hardware ni firma. La CLI no incluye dependencias npm externas. El resultado no constituye certificación de seguridad.
