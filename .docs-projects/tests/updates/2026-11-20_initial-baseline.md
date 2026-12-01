UPDATE 2026-11-20 — Línea Base Inicial (tests) Contexto: Auditoría conceptual completa del búnker de
aseguramiento de calidad por espejo tests (@floripa-dignidade/qa-mirror v1.1.0, 13 archivos, ~16,548
tokens — escaneado con snapshot-manual.js). Capacidades registradas: Infraestructura Jest 30 +
@swc/jest (jest.config.ts): Transpilación aislada del .swcrc de producción (swcrc: false, es2022,
commonjs), resolución dinámica de alias @floripa-dignidade/_ leída directamente desde
tsconfig.base.json (con parser JSONC de typescript), soporte jsdom por defecto +
@testing-library/jest-dom + override @jest-environment node. 6 Suites Espejo Implementadas (35+
aserciones): GlobalBaseException.spec.ts (inmutabilidad Object.freeze, contrato
ExceptionContractSchema, protección de claves núcleo). ExtractTelemetryIngestBatch.spec.ts (escudo
anti-DoS 64 KiB con multibyte UTF-8, 400/413, límite de 25 señales y normalización polimórfica).
LogTransportDriver.spec.ts (asimetría servidor PostgREST vs navegador, mocks de Web Worker/Merkle
bajo concurrencia, localStorage, debounce 5 s, flush en >= 20 señales y reconexión hidden/online).
ResolveCorrelationIdentifier.spec.ts (validación/trimming UUID v4 y contención ante inyecciones).
TransmitClientTelemetryBatch.spec.ts (fragmentación en lotes de 20, presupuesto keepalive <= 60 KB,
correlación compartida y contención de red). BuildGranularContextSnapshot.spec.ts (adaptador
IContextEnvironmentPort virtual en memoria: 4 capas, elisión AST, redacción de secretos, modo
AI_HEALING_MINIMAL JSON y degradación por presupuesto de tokens). Hallazgos críticos y deuda
registrada: Ausencia física de tests/src/index.ts pese a ser declarado en package.json
(main/exports) y project.json (build.options.main), lo que rompe el target build; umbral global de
cobertura del 80% sobre todo libs/\*\*/_.ts inalcanzable con solo 6 specs actuales; desfase entre
coverageDirectory (coverage/tests) y project.json outputs (coverage/tests/qa-mirror); dependencias
fantasma en package.json (@floripa-dignidade/telemetry, @floripa-dignidade/context-snapshot-engine);
ExtractTelemetryIngestBatch.spec.ts rompe el límite de módulos Nx y la simetría libs/ al importar
código de apps/floripa-dignidade; tsconfig.spec.json desconectado del target typecheck y uso de
CommonJS (require/module.exports) en jest.config.ts bajo "type": "module".
