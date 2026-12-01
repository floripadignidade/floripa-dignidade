'use client';

/**
 * @file libs/shared/ui-foundry/src/lib/organisms/navigation-header/molecules/MobileNavigationLinkList.tsx
 * @section Shared UI Foundry - Mobile Navigation Link List (Molecule)
 * @description Agrupación accesible de enlaces institucionales dentro del cajón móvil,
 * propagando el cierre tras navegación y validando los literales localizados.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & Clean Paths).
 * Normas: ISO/IEC 11179, ISO/IEC 25010, W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import React, { useMemo } from 'react';
import { Info, Newspaper, ShieldCheck } from 'lucide-react';
import { z } from 'zod';

import type { IMainNavigationHeaderI18n } from '@floripa-dignidade/shared-ui-contracts';

import { MobileNavigationLink } from '../atoms/MobileNavigationLink';

const MobileNavigationPathsSchema = z
  .object({
    identity: z.string().min(1),
    transparency: z.string().min(1),
    press: z.string().min(1),
  })
  .readonly();

/**
 * @interface IMobileNavigationLinkListProperties
 * @description Contrato inmutable para la lista de enlaces institucionales móviles.
 */
export interface IMobileNavigationLinkListProperties {
  readonly translationDictionary: IMainNavigationHeaderI18n['navigationPaths'];
  readonly onNavigateAction?: () => void;
  readonly ariaLabelLiteral?: string;
}

/**
 * Renderiza la lista vertical de enlaces principales con área táctil mínima WCAG.
 *
 * @param propertiesSnapshot - Rutas localizadas y callback opcional tras selección.
 * @returns {React.ReactElement} Grupo accesible de enlaces de navegación móvil.
 */
export const MobileNavigationLinkList: React.FC<IMobileNavigationLinkListProperties> = ({
  translationDictionary,
  onNavigateAction,
  ariaLabelLiteral,
}) => {
  const validatedNavigationPaths = useMemo(
    () =>
      MobileNavigationPathsSchema.parse({
        identity: translationDictionary.identity,
        transparency: translationDictionary.transparency,
        press: translationDictionary.press,
      }),
    [
      translationDictionary.identity,
      translationDictionary.transparency,
      translationDictionary.press,
    ],
  );

  const groupAriaLabelLiteral =
    ariaLabelLiteral ??
    `${validatedNavigationPaths.identity} / ${validatedNavigationPaths.transparency} / ${validatedNavigationPaths.press}`;

  return (
    <div className="flex flex-col gap-2" role="group" aria-label={groupAriaLabelLiteral}>
      <MobileNavigationLink
        hrefLiteral="/identidad"
        labelLiteral={validatedNavigationPaths.identity}
        iconNode={<Info size={20} aria-hidden="true" />}
        {...(onNavigateAction !== undefined && { onNavigateAction })}
      />

      <MobileNavigationLink
        hrefLiteral="/transparencia"
        labelLiteral={validatedNavigationPaths.transparency}
        iconNode={<ShieldCheck size={20} aria-hidden="true" />}
        {...(onNavigateAction !== undefined && { onNavigateAction })}
      />

      <MobileNavigationLink
        hrefLiteral="/prensa"
        labelLiteral={validatedNavigationPaths.press}
        iconNode={<Newspaper size={20} aria-hidden="true" />}
        {...(onNavigateAction !== undefined && { onNavigateAction })}
      />
    </div>
  );
};
