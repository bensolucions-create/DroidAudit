# Modelo de amenazas — alfa de solo lectura

| Riesgo | Control implementado | Límite residual |
|---|---|---|
| Ejecución de comandos por entrada maliciosa | Lista fija de operaciones, argumentos separados, shell del PC desactivado, gramática estricta de paquetes y puerto | ADB y el dispositivo siguen siendo parte de la base de confianza |
| Dispositivo equivocado | Solo un transporte autorizado, ID de transporte en cada llamada, rechazo de seriales de emuladores y formatos de red normales | La autorización ADB no acredita titularidad; el usuario confirma y verifica USB |
| Exfiltración o filtración | Sin red del proyecto, sin persistencia automática ni salida ADB cruda; resumen agregado opcional | Inventario visible en consola; un sistema host comprometido puede acceder a él |
| Inyección o control de terminal | Validación de propiedades y paquetes, serialización JSON, errores acotados | No se acepta salida inesperada; un firmware diferente puede requerir adaptación |
| Daño a Android | No existe ruta de ejecución de modificación ni opción de comandos arbitrarios | ADB puede iniciar servidor local y el dispositivo puede registrar la actividad; ADB oficial no es parte del código auditado |
| Consumo de memoria o bloqueos | Tiempo máximo 30 s y límite 8 MiB por consulta | Fallos del dispositivo o plataformas con inventarios muy grandes pueden detener la auditoría |
| Informe incorrecto por estado cambiante | Reconciliación de conjuntos y error ante incoherencia | No es snapshot atómico; cambios concurrentes sutiles pueden escapar |
| Clasificación errónea | Desconocidos sin recomendaciones; confianza explícita; separación entre permisos y conducta | Un nombre de paquete no autentica un proveedor ni garantiza función |
| Sobrescritura de archivo | Exportación opt-in con nombre acotado, creación exclusiva y permisos 0600 cuando el SO los aplica | Windows utiliza ACL del directorio; elegir carpeta privada |
| Cadena de suministro | Node.js y Platform-Tools oficiales provistos por usuario; cero dependencias npm; licencia incluida | Falta proceso de firma y publicación de releases, revisión de upstream y pruebas sobre Windows |

## Criterios pendientes para una versión estable

- Prueba física de solo lectura en al menos tres fabricantes diferentes.
- Verificar la salida real de ADB: dispositivos conectados, inventarios y compatibilidad del puerto local en Windows.
- Pruebas adicionales de desconexión, timeout, permisos denegados, perfiles administrados y reinicio del servidor.
- Revisión independiente y legal del disclaimer y la licencia, y de la disponibilidad del nombre.
- Controles recomendados del repositorio: aislamiento, 2FA/passkey, revisión obligatoria de pull requests según plan, protección de rama, Actions con permisos mínimos y acciones fijadas a SHA completo cuando se configuren. Secret scanning/push protection y dependencias según disponibilidad.
- No incluir información de otros proyectos, datos del teléfono, binarios de terceros ni reportes privados.
