'use client';

/**
 * @file apps/floripa-dignidade/src/app/[locale]/_shared/dashboards/components/PortalLogoutButton.tsx
 * @section Role Dashboards UI - Portal Logout Button (Client Atom)
 * @description Botón accesible de cierre de sesión del portal ciudadano. Invoca
 * `POST /api/auth/logout` con timeout SRE (`8_000 ms`), registra telemetría sin PII y
 * redirige a la portada localizada tras limpiar la cookie `HttpOnly`.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & WCAG 2.2 AAA).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 e ISO/IEC 27001.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useCallback, useState } from 'react';

import type { TSupportedLocale } from '@floripa-dignidade/contracts';
import { GlobalActionButton } from '@floripa-dignidade/shared-ui-foundry';
import {
  EmitTelemetrySignal,
  ModuleIdentifierSchema,
  OperationCodeSchema,
  ResolveCorrelationIdentifier,
} from '@floripa-dignidade/telemetry';

export interface IPortalLogoutButtonProperties {
  readonly activeLocaleIdentifier: TSupportedLocale;
  readonly buttonLabelLiteral: string;
  readonly processingLabelLiteral: string;
  readonly ariaLabelLiteral: string;
}

const LOGOUT_BUTTON_MODULE_IDENTIFIER = ModuleIdentifierSchema.parse('PORTAL_LOGOUT_BUTTON_UI');
const LOGOUT_CLICKED_OPERATION_CODE = OperationCodeSchema.parse('PORTAL_LOGOUT_TRIGGERED');
const LOGOUT_REQUEST_TIMEOUT_MILLISECONDS_QUANTITY = 8_000;

/**
 * Ejecuta invalidación de sesión en `/api/auth/logout` y redirige a la raíz del portal.
 */
export const PortalLogoutButton: React.FC<IPortalLogoutButtonProperties> = ({
  activeLocaleIdentifier,
  buttonLabelLiteral,
  processingLabelLiteral,
  ariaLabelLiteral,
}) => {
  const router = useRouter();
  const [isSubmittingLogoutBoolean, setIsSubmittingLogoutBoolean] = useState<boolean>(false);

  const handleLogoutAction = useCallback(async (): Promise<void> => {
    if (isSubmittingLogoutBoolean) {
      return;
    }

    const correlationIdentifier = ResolveCorrelationIdentifier();
    setIsSubmittingLogoutBoolean(true);

    try {
      void EmitTelemetrySignal({
        occurrenceTimestampISO: new Date().toISOString(),
        severityLevelLiteral: 'INFO',
        moduleIdentifierLiteral: LOGOUT_BUTTON_MODULE_IDENTIFIER,
        operationCodeLiteral: LOGOUT_CLICKED_OPERATION_CODE,
        correlationIdentifier,
        messageContentLiteral: 'Cierre de sesión iniciado desde panel especializado.',
        semanticIntentTag: 'UI_PORTAL_LOGOUT_CLICK',
        contextMetadataSnapshot: Object.freeze({
          activeLocaleIdentifier,
        }),
      });

      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'X-Floripa-Correlation-ID': correlationIdentifier,
        },
        signal: AbortSignal.timeout(LOGOUT_REQUEST_TIMEOUT_MILLISECONDS_QUANTITY),
      });
    } catch {
      // Mantiene redirección determinista aunque la conexión falle tras expiración local.
    } finally {
      setIsSubmittingLogoutBoolean(false);
      router.push('/');
      router.refresh();
    }
  }, [activeLocaleIdentifier, isSubmittingLogoutBoolean, router]);

  return (
    <GlobalActionButton
      visualIntentConfigurationLiteral="OUTLINE"
      isPolymorphicBoolean={false}
      isExecutionLoadingBoolean={isSubmittingLogoutBoolean}
      actionIdentifierLiteral="PORTAL_DASHBOARD_LOGOUT"
      forensicTestIdentifier="PORTAL_LOGOUT_BUTTON"
      accessibilityConfiguration={{
        accessibilityLabelLiteral: ariaLabelLiteral,
      }}
      externalClassName="bg-white px-6 py-3 text-sm"
      onClick={() => {
        void handleLogoutAction();
      }}
    >
      <LogOut className="h-4 w-4" aria-hidden="true" />
      <span>{isSubmittingLogoutBoolean ? processingLabelLiteral : buttonLabelLiteral}</span>
    </GlobalActionButton>
  );
};
