# Política de privacidad / Privacy notice

## Español

DroidAudit es una herramienta local y experimental de solo lectura mantenida como proyecto de BEN Solutions. No requiere registro ni cuenta y no incorpora publicidad, telemetría, servicios de análisis, un servidor propio ni envío automático de informes.

**Datos consultados:** fabricante, modelo, versión y parche del sistema Android, inventario del usuario 0, instalador registrado, estado de habilitación y, si se solicita, permisos seleccionados de instalación de un paquete. El programa procesa la lista de dispositivos ADB para seleccionar un transporte; no incluye el número de serie en el informe. No consulta contenidos de mensajes, contactos, fotos, archivos personales, IMEI ni ubicación.

**Almacenamiento:** los resultados se muestran en la consola local. Solo si se solicita mediante `--summary`, se crea un JSON local de recuentos agregados sin nombres de paquetes ni identificadores del dispositivo. El programa no transmite esos datos. El propietario decide qué conserva, elimina o comparte. La consola, el sistema operativo y las herramientas ADB pueden conservar historiales independientemente del proyecto.

**Precauciones:** utilice únicamente un dispositivo propio o autorizado, un equipo de confianza y Platform-Tools oficiales. No comparta inventarios, registros crudos ni información personal en GitHub. Incluso los recuentos agregados deben revisarse. Revoque la autorización USB y desactive la depuración cuando termine si no la necesita.

GitHub y las herramientas externas tienen prácticas de privacidad propias y quedan fuera del alcance de DroidAudit. Consulte [DISCLAIMER.md](DISCLAIMER.md) y [SECURITY.md](SECURITY.md).

## English

DroidAudit is an experimental, local, read-only tool maintained as a BEN Solutions project. It requires no account and includes no ads, telemetry, analytics, project server or automatic report submission.

**Data queried:** Android manufacturer, model, OS version and security patch, user 0 package inventory, recorded installer and enabled state, plus selected install permissions when requested. The ADB device list is processed to select a transport; the serial is not included in reports. The program does not query message contents, contacts, photographs, personal files, IMEI or location.

**Storage:** results appear in the local console. The optional `--summary` flag creates a local JSON containing aggregate counts without package names or device identifiers. The program does not transmit these data. Users control retention, deletion and sharing. Console history, the operating system and ADB may independently retain records.

**Precautions:** use only authorized devices, trusted computers and official Platform-Tools. Do not share raw logs, personal information or inventories on GitHub. Review even aggregate counts before sharing. Revoke USB authorization and disable debugging when no longer needed.

GitHub and external tools have their own privacy practices, outside DroidAudit's scope. See [DISCLAIMER.md](DISCLAIMER.md) and [SECURITY.md](SECURITY.md).
