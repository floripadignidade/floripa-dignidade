/**
 * @file apps/content-manager-system/src/infrastructure/CloudStoragePlugin.ts
 * @section CMS Infrastructure - Cloud Storage Plugin
 * @description Configura el adaptador de persistencia S3-Compatible sobre Supabase Storage
 * para los objetos multimedia administrados por la colección `media-vault` (ADR 0015).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa) e ISO/IEC 25010 (Portabilidad y Seguridad).
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { s3Storage } from '@payloadcms/storage-s3';

import { MediaVaultCollection } from '../collections/infrastructure/MediaVault.collection';

interface ICloudStorageConfiguration {
  readonly endpointLiteral: string;
  readonly accessKeyIdSecret: string;
  readonly secretAccessKeySecret: string;
  readonly regionLiteral: string;
  readonly bucketNameLiteral: string;
}

/**
 * Genera la configuración del plugin de almacenamiento S3-Compatible en la nube.
 *
 * @param configuration - Credenciales y coordenadas del bucket S3 en Supabase.
 * @returns Plugin configurado para Payload CMS.
 */
export const CreateCloudStoragePlugin = (configuration: ICloudStorageConfiguration) =>
  s3Storage({
    collections: {
      [MediaVaultCollection.slug]: true,
    },
    bucket: configuration.bucketNameLiteral,
    config: {
      endpoint: configuration.endpointLiteral,
      credentials: {
        accessKeyId: configuration.accessKeyIdSecret,
        secretAccessKey: configuration.secretAccessKeySecret,
      },
      region: configuration.regionLiteral,
      forcePathStyle: true,
    },
  });
