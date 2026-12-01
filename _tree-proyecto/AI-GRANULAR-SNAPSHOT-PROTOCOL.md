# PROTOCOLO OPERATIVO DE SNAPSHOTS GRANULARES Y AUDITORÍA DE INTEGRIDAD PARA IA

**Identificador:** FD-GRANULAR-SNAPSHOT-PROTOCOL-02  
**Estándar:** OEDP-V18.1 / ISO/IEC 11179 / ISO/IEC/IEEE 42010  
**Raíz del Proyecto Objetivo:**
`C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade`  
**Directorio del Utilitario:**
`C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\_granular-snapshoots`

---

## 1. PROPÓSITO Y ARQUITECTURA DE LA HERRAMIENTA

El directorio paralelo `_granular-snapshoots/` reemplaza la captura masiva de contexto (~1.050.000
tokens) por dos herramientas independientes de Node.js 20+ ESM sin dependencias externas:

1. **Generador Acumulativo Multi-Ruta (`generate-granular-snapshot.mjs` / `pnpm run granular`):**
   - Lee el archivo independiente `targets-list.txt` (solo rutas, una por línea; mezcla libre de
     archivos y carpetas; soporta comentarios `#` o `//`, comillas y deduplicación de
     solapamientos).
   - **No aplica listas de exclusión** ni filtros de extensión: toda ruta textual solicitada se
     incluye (incluidas `.docs/`, `tests/`, `.github/`, `.husky/` o `public/`), protegiendo
     únicamente contra contenido binario (salvo `--force`) y recursión interna en `.git` /
     `node_modules`.
   - Emite métricas verbosas por cada objetivo solicitado, conteo total por estado, árbol
     consolidado, índice numerado `1..N`, contenido íntegro y Top 10 de consumo de tokens.
2. **Generador Independiente de Árbol y Estado (`generate-project-tree-status.mjs` /
   `pnpm run tree:deep`):**
   - Escanea la topología del proyecto leyendo únicamente `lstat` y cabeceras de `8 KiB` (sin volcar
     cuerpos de código fuente).
   - Emite el árbol completo y el listado plano numerado con el estado de cada archivo
     (`[INCLUIDO]`, `[IGNORADO:*]`, `[BINARIO]`, `[VACÍO]`, `[ERROR]`), peso, tokens estimados y
     ruta absoluta en Windows lista para copiar.

---

## 2. MANDATO OBLIGATORIO AL INICIAR UN NUEVO HILO CON UN SNAPSHOT GRANULAR

Cuando el Arquitecto Humano cargue un reporte `*_granular-snapshot.txt` en un hilo nuevo (o en
cualquier turno de seguimiento), la Inteligencia Artificial está obligada a ejecutar el siguiente
protocolo **antes de diagnosticar, documentar o refactorizar código**:

### Paso 1: Auditoría de Integridad y Completitud

1. Revisa la `SECCIÓN 2` (conteo cuantitativo), la `SECCIÓN 3` (rutas solicitadas en
   `targets-list.txt`) y la `SECCIÓN 5` (índice numerado de archivos procesados).
2. Compara los archivos recibidos contra:
   - La lista previa que tú o el operador solicitaron para esa tarea.
   - Las importaciones locales (`@floripa-dignidade/*`, rutas relativas `./` o `../`, esquemas
     `.schema.ts`, `package.json` del workspace o pruebas espejo en `tests/`) referenciadas dentro
     del código cargado.
3. Declara obligatoriamente al inicio de tu respuesta el **Dictamen de Integridad del Snapshot**:
   - **Estado de Integridad:** `ÍNTEGRO` o `INCOMPLETO`.
   - **Corroboración Cuantitativa:**
     `N rutas solicitadas -> M archivos procesados (X incluidos, Y vacíos, Z binarios, W faltantes/error)`.
   - **Archivos Faltantes:** `Ninguno` o la lista exacta indicando si faltó por `MISSING`, `ERROR`,
     `BINARY_SKIPPED` o por ser una dependencia local importada no solicitada aún.
   - **Archivos Sobrantes / Redundantes:** `Ninguno` o las rutas que no corresponden al foco actual
     o que convendría retirar de `targets-list.txt` para ahorrar presupuesto de contexto.

### Paso 2: Emisión Obligatoria de Listado Complementario (Si Falta Algún Archivo)

Si el dictamen resulta **`INCOMPLETO`** (o si tras leer el código necesitas abrir dependencias
adicionales para no adivinar contratos), debes entregar al final de tu respuesta un bloque `text`
100% limpio para copiar y pegar en `targets-list.txt`, conteniendo **únicamente** las rutas
complementarias requeridas (o el bloque completo depurado si reemplazas la lista actual):

- **Prohibido** incluir viñetas (`-`, `*`), numeración (`1.`), comillas ni explicaciones dentro del
  bloque `text`.
- **Obligatorio** usar una ruta absoluta completa en Windows por línea bajo la raíz oficial:
  `C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\...`

---

## 3. REGLAS PARA SOLICITAR RUTAS GRANULARES DESDE EL ÁRBOL DE ESTADO

1. **Consultar el Mapa Vivo Primero:** Antes de pedir rutas, revisa el último reporte generado por
   `generate-project-tree-status.mjs` (`--expand-ignored`) para verificar que cada ruta exista
   realmente y evaluar sus tokens estimados.
2. **Mínimo Necesario por Turno:** Solicita archivos individuales cuando audites un aparato puntual
   y su radio de impacto; solicita carpetas completas únicamente para módulos acotados (por ejemplo
   `.husky`, `.github`, `database`, o un único paquete en `libs/`).
3. **Orden por Capas Arquitectónicas:** Ordena las rutas en el bloque `text` siguiendo la secuencia:
   `Configuración / Contratos -> Dominio / Lógica -> Transporte / UI -> Pruebas / Documentación`.
4. **Control de Binarios:** Si un archivo figura como `[BINARIO]` en el inventario de estado y su
   lectura literal es estrictamente indispensable, indícalo fuera del bloque `text` para que el
   operador ejecute `pnpm run granular:force`.

### Ejemplo Válido de Bloque Copiable para `targets-list.txt`

```text
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\eslint.config.mjs
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\commitlint.config.mjs
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\.lintstagedrc.json
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\package.json
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\.husky
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\.github
C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\floripa-dignidade\libs\contracts
```

---

## 4. COMANDOS OPERATIVOS PARA EL OPERADOR HUMANO

Desde `C:\Users\VAIO\apps\aaa-proyectos-propios\floripa-dignidade-container\_granular-snapshoots`:

```bat
pnpm run granular
pnpm run granular:clear
pnpm run granular:force
pnpm run tree
pnpm run tree:deep
```

_(Equivalentes directos sin `pnpm`: `node generate-granular-snapshot.mjs` y
`node generate-project-tree-status.mjs --expand-ignored`)._

---

## 5. MEJORAS FUTURAS E IMPLEMENTACIÓN GRADUAL

1. **Detección Automática de Dependencias Locales Faltantes (Corto Plazo):** Analizar los imports
   `@floripa-dignidade/*` o relativos de los archivos recolectados para sugerir en la `SECCIÓN 3`
   del reporte posibles archivos relacionados no incluidos en `targets-list.txt`.
2. **Control Preventivo de Presupuesto de Tokens (`--max-total-tokens`, Corto Plazo):** Incorporar
   un umbral configurable (por ejemplo `180,000` tokens) que emita advertencia en consola antes de
   consolidar listas demasiado pesadas.
3. **Modo Esqueleto AST Selectivo (`--skeleton-deps`, Mediano Plazo):** Permitir marcar líneas
   opcionales en `targets-list.txt` o pasar dependencias secundarias en formato resumido (solo
   firmas e interfaces públicas), manteniendo el 100% del código en los archivos principales bajo
   auditoría.
4. **Exportación Directa de Lista de Faltantes (Mediano Plazo):** Emitir al final de
   `report-writer.mjs` un bloque auxiliar con las rutas `[MISSING]` o `[BINARY_SKIPPED]` cuando
   existan errores para facilitar su depuración inmediata.
