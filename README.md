# DroidAudit

**Tu dispositivo. Tus datos. Tus decisiones. / Your device. Your data. Your choices.**

Prototipo experimental de auditoría local de aplicaciones Android mediante ADB (v0.1.0-alpha.1). No es un antivirus ni un desbloqueador. Esta versión **solo lee información** y no requiere root. No instala, desinstala, desactiva, fuerza detenciones ni cambia permisos o ajustes. No modifica controles empresariales, antirrobo, financiación, seguridad o administración de dispositivos.

Experimental local Android package audit via ADB. Read-only: it does not modify device controls. No account, ads, telemetry, cloud backend or external npm dependencies.

> **Estado: alfa experimental (código fuente).** Las pruebas automatizadas no sustituyen las pruebas en teléfonos reales ni una auditoría independiente. No se recomienda para dispositivos de producción.

## Requisitos / Requirements

- PC con Node.js 22 o posterior.
- [Android SDK Platform-Tools oficiales](https://developer.android.com/tools/releases/platform-tools); DroidAudit no distribuye ADB ni descarga ejecutables.
- Un único dispositivo físico propio o expresamente autorizado, conectado por USB, desbloqueado y con depuración USB autorizada en Android.
- Para esta alfa: usuario principal Android (user 0). La detección de transporte rechaza emuladores y formatos de red habituales, pero no constituye prueba criptográfica de que la conexión sea USB. No utilizar con servidores ADB remotos ni con otros dispositivos conectados.

## Uso / Usage

Clonar el repositorio o descargar su código fuente y abrir una terminal en la carpeta del proyecto. No se necesita instalar dependencias de npm. No hay instalador oficial ni release binaria.

```powershell
node src/cli.mjs --help
node src/cli.mjs --adb "C:\Android\platform-tools\adb.exe" --port 5038 --consent
```

El puerto por defecto es 5037. Se admite 5038 si tu servidor local está configurado allí o hay conflicto de herramientas. La aplicación puede iniciar el servidor ADB local si no está activo. No inicia conexiones ADB de red.

Consultar permisos concedidos de instalación seleccionados de un paquete que figura en el inventario:
```powershell
node src/cli.mjs --adb "C:\Android\platform-tools\adb.exe" --port 5038 --consent --inspect com.example.app
```

Exportar **solo recuentos agregados** en un archivo nuevo de la carpeta actual:
```powershell
node src/cli.mjs --adb "C:\Android\platform-tools\adb.exe" --port 5038 --consent --summary audit-resumen.json
```

El inventario completo aparece de forma local en la consola; podría revelar aplicaciones personales y datos del modelo. No lo compartas sin revisarlo. El archivo agregado excluye nombres de paquetes, instaladores, identificadores y modelo. Incluso los recuentos pueden ser sensibles. No se sobrescriben informes existentes.

## Qué mide / What it measures

- Fabricante, modelo, versión de Android y parche de seguridad reportados por el dispositivo.
- Inventario del usuario 0: sistema o tercero, habilitado o deshabilitado, instalador registrado.
- Catálogo preliminar de una pequeña selección de paquetes; un paquete desconocido no recibe clasificación de seguridad.
- Con `--inspect`, declaración de permisos de instalación seleccionados; no abarca permisos runtime, roles, AppOps ni ejecución real.
- Recuentos opcionales para exportación local.

Un permiso declarado no demuestra vigilancia; un instalador registrado no demuestra instalación sin consentimiento; un nombre de paquete no garantiza identidad ni función. El catálogo no marca malware ni autoriza eliminar componentes. Las observaciones de un dispositivo no son universales.

## Pruebas / Tests

```sh
npm test
```

Pruebas con datos sintéticos y un ejecutable ADB simulado en Linux. En Windows se omite la prueba de subproceso simulada. Falta validación con teléfonos físicos, Windows, distintos fabricantes y versiones. No se ofrece instalador ni binarios de distribución en esta etapa.

## Antes de contribuir / Before contributing

Read [DISCLAIMER.md](DISCLAIMER.md), [PRIVACY.md](PRIVACY.md), [SECURITY.md](SECURITY.md), [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md), and [CONTRIBUTING.md](CONTRIBUTING.md). No logs de teléfonos, volcados, APK de terceros, credenciales, datos personales ni evidencias brutas deben incorporarse al repositorio.

**Licencia: GPL-3.0-only.** Consulte [LICENSE](LICENSE). No existe afiliación, aprobación ni patrocinio por parte de fabricantes, operadores, Android, Google o Meta. Las marcas se mencionan únicamente para identificar componentes.
