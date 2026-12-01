/**
 * @file apps/content-manager-system/src/collections/governance/organizations/OrganizationsFields.ts
 * @section CMS Governance - Organizations Fields Schema (Atom)
 * @description Define la estructura de pestañas, campos de identidad legal (validación CNPJ),
 * parámetros de branding multi-tenant conforme a ADR 0029 y configuración operativa
 * de red para cada organización registrada en el CMS.
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Mantenibilidad y Seguridad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import type { CollectionConfig } from 'payload';

import {
  validateEnterpriseCnpjFormat,
  validateHexadecimalColorFormat,
  validateSlugFormat,
} from './OrganizationsValidators';

/**
 * @name ORGANIZATIONS_FIELDS_COLLECTION
 * @description Definición de pestañas y campos estructurales para organizaciones en Payload CMS.
 */
export const ORGANIZATIONS_FIELDS_COLLECTION: CollectionConfig['fields'] = [
  {
    type: 'tabs',
    tabs: [
      {
        label: 'Dados Institucionais',
        fields: [
          {
            type: 'row',
            fields: [
              {
                name: 'institutionalNameLiteral',
                type: 'text',
                required: true,
                label: 'Nome Institucional',
                admin: { width: '50%' },
              },
              {
                name: 'legalIdentificationLiteral',
                type: 'text',
                required: true,
                unique: true,
                label: 'Identificação Legal (CNPJ)',
                validate: validateEnterpriseCnpjFormat,
                admin: {
                  width: '50%',
                  description: 'CNPJ válido (14 dígitos com verificação Módulo 11).',
                },
              },
            ],
          },
          {
            name: 'institutionalSlugLiteral',
            type: 'text',
            required: true,
            unique: true,
            label: 'Slug de Rede (URL)',
            validate: validateSlugFormat,
            admin: {
              description: 'Identificador único para subdomínios ou rotas dinâmicas do portal.',
            },
          },
        ],
      },
      {
        label: 'Identidade Visual (Branding)',
        fields: [
          {
            type: 'row',
            fields: [
              {
                name: 'primaryBrandColorHex',
                type: 'text',
                label: 'Cor Primária (Hex)',
                defaultValue: '#003366',
                validate: validateHexadecimalColorFormat,
                admin: {
                  width: '50%',
                  description: 'Cor Azul Hércules de Autoridade (CSS Variable Override).',
                },
              },
              {
                name: 'secondaryBrandColorHex',
                type: 'text',
                label: 'Cor Secundária (Hex)',
                defaultValue: '#F5A623',
                validate: validateHexadecimalColorFormat,
                admin: {
                  width: '50%',
                  description: 'Cor Âmbar de Conversão e Impacto Social.',
                },
              },
            ],
          },
          {
            name: 'institutionalLogoIdentifier',
            type: 'upload',
            relationTo: 'media-vault',
            label: 'Logotipo Oficial',
            required: false,
          },
        ],
      },
      {
        label: 'Configuração de Rede',
        fields: [
          {
            name: 'isRootOrganizationBoolean',
            type: 'checkbox',
            defaultValue: false,
            label: 'Organização Master (Raiz)',
            admin: {
              description:
                'Define se esta entidade possui autoridade sobre as demais na rede institucional.',
            },
          },
          {
            name: 'operationalStatusLiteral',
            type: 'select',
            required: true,
            defaultValue: 'ACTIVE',
            label: 'Status de Operação',
            options: [
              { label: 'Ativa e Verificada', value: 'ACTIVE' },
              { label: 'Suspensa por Auditoria', value: 'SUSPENDED' },
              { label: 'Arquivada/Inativa', value: 'ARCHIVED' },
            ],
          },
        ],
      },
    ],
  },
];
