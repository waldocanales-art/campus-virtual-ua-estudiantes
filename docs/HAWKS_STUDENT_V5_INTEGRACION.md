# V5.0 · integración y evidencia
Estado: desarrollo, no producción. No hay sesiones administrativas confirmadas en n8n/Vercel.
## Orden de puesta en marcha
- Crear tabla desde n8n/HAWKS_STUDENT_V5_TABLE_SCHEMA.json (especificación, no importación directa). Usar tests/fixtures/student-v5-demo.csv solo en entorno de prueba. El sheet_id ficticio debe tener su propio equipo y credencial de prueba aislados; no insertar datos ficticios en tablas productivas.
- Importar CORE OFF, vincular tabla y credencial Header Auth X-HAWKS-Key. No activar antes de verificar.
- Generar dos secretos diferentes de 32 bytes con un gestor de contraseñas. No copiarlos a GitHub ni al chat. En Vercel Preview únicamente: HAWKS_V5_WEBHOOK, HAWKS_V5_WEBHOOK_SECRET, HAWKS_V5_SESSION_SECRET y HAWKS_V5_ENABLED. Habilitar solo tras pruebas y limitación de intentos.
- El workflow HISTORICO DRY RUN OFF lee Registro Gestion EPG por fecha exacta, hasta 500 filas/día. Cambiar CONFIGURAR_FECHA_YYYY-MM-DD a una fecha concreta. Si llega al límite, no asumir cobertura: subdividir con filtros verificables o exportación paginada. Solo produce candidatos de CORE25 y comunicaciones con ID Gmail; no afirma envío efectivo. No copia cuerpos ni observaciones. Todos publicado=false. No escribe en tablas. Comparar equipo y evidencia en fuentes originales, reconciliar por event_id antes de insertar; conservar aprobación existente, nunca reescribir publicado indiscriminadamente. Otros movimientos (Drive, REViSA, Turnitin, repositorio) y sincronización automática quedan pendientes de contrato de datos y prueba.
- Desplegar rama dev/hawks-student-v5 como Preview protegido, no promover a producción. Ruta /v5. Validar credenciales ficticias, aislamiento de equipos, rechazo sin secreto, expiración, actualización y salida. Revisar riesgo V4 previo y acceso individual antes de datos reales.
## Pruebas
node tests/student-v5-core.mjs
node tests/student-v5-historico.mjs
CI de rama: instala dependencias y compila. Requiere GitHub Actions habilitado. No contiene credenciales.
No se ha verificado importación real, tabla creada, sesión administrativa, despliegue, ni historial real.
