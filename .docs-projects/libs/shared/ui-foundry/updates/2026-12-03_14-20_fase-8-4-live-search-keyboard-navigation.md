# Actualización Incremental: Búsqueda Viva con Clasificación, Resaltado y Teclado (`libs/shared/ui-foundry`)

**Fecha:** `2026-12-03 14-20` (`America/Sao_Paulo`)  
**Alcance:** `libs/shared/ui-foundry/src/lib/molecules/{GlobalSearchWidget.tsx,atoms/{SearchFeedbackPanel,SearchResultHighlightText}.tsx,logic/SearchWidgetPresentationHelpers.ts}`

---

## Resumen de Cambios Aplicados

1. **Helpers Puros y Clasificación (`SearchWidgetPresentationHelpers.ts`):**
   - Extraídos `fetchPortalSearchResultsAction` (`GET /api/search`),
     `groupSearchResultsByCategoryAction` y etiquetas localizadas por categoría en `pt-BR`, `es-ES`
     y `en-US`.
2. **Resaltado Seguro (`SearchResultHighlightText.tsx`):**
   - Átomo de resaltado por tokens sin `dangerouslySetInnerHTML`, con contraste WCAG 2.2 AAA.
3. **Panel y Combobox WAI-ARIA (`GlobalSearchWidget.tsx` + `SearchFeedbackPanel.tsx`):**
   - Implementados `role="combobox"`, `role="listbox"`, `role="option"`, `aria-activedescendant`,
     navegación completa con `ArrowDown`, `ArrowUp`, `Enter` y `Escape`, manteniendo los archivos
     bajo límites SRP y complejidad `<= 5`.

```

```
