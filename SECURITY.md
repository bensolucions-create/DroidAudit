# Seguridad / Security

La alfa tiene modo único de solo lectura. No hay interfaz para ejecutar comandos arbitrarios, descargar scripts, instalar APK, modificar configuraciones o administrar dispositivos. El motor usa argumentos validados y subprocess sin shell del PC; el shell ADB solo recibe verbos fijos y nombres de paquetes estrictamente validados.

- Solo un transporte autorizado; puerto local configurable.
- ADB oficial provisto por el usuario. La ruta absoluta, el nombre de archivo y su existencia se comprueban; **no autentican** la firma del binario. Verifique su procedencia.
- Sin servidor de DroidAudit, telemetría, red de aplicación ni actualización automática.
- Exportación agregada explícita y no destructiva; no guarda salida ADB cruda.
- Catálogo de evidencia limitado; no contiene comandos, instrucciones de desbloqueo ni afirmaciones de malware.
- No es una frontera de seguridad ante un computador, binario ADB o Android comprometidos.

## Reporte responsable / Responsible disclosure

Utilice la función privada de reporte de vulnerabilidades del repositorio (Security > Report a vulnerability) si está habilitada. Si no lo está, contacte al mantenedor por un canal privado y acuerde el envío de evidencia mínima. No publique credenciales, claves, JSON privados ni pasos de explotación en issues. No se promete un SLA de respuesta durante la alfa. Se recomienda activar el reporte privado antes de abrir el repositorio.

No adjunte registros crudos, IMEI, seriales, MAC, cuentas, SSID, tokens, identificadores, firmas o archivos extraídos de dispositivos. Utilice ejemplos sintéticos.

## Estado / Status

No auditado por terceros ni probado en hardware real. La revisión de código y las pruebas automatizadas reducen riesgos concretos, no certifican seguridad. No hay releases firmadas ni binarios publicados. La habilitación de cualquier cambio de estado debe pasar por una nueva evaluación de seguridad y no forma parte de esta versión.
