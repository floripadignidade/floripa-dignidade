# `@floripa-dignidade/social-media`

Núcleo contractual fundacional (**Stub Contractual Documentado**) para futura difusión editorial en
redes sociales externas (**Facebook**, **Instagram** y **Threads**) bajo `OEDP-V18.1`.

## Estado Arquitectónico Actual

- **Implementado:** Catálogo congelado `SOCIAL_MEDIA_PLATFORMS`, contratos Zod inmutables
  (`SocialMediaPlatformSchema`, `SocialMediaPublicationStatusSchema`, `SocialMediaPostSchema`) y
  puerto `ISocialMediaProvider`.
- **Proyectado (Post-Deploy):** Adaptadores aislados bajo `src/lib/{facebook,instagram,threads}/` y
  tabla SQL `social_media_campaigns` (`database/04_*.sql`). Los adaptadores de cada plataforma no
  deben importarse entre sí.

## Comandos de Verificación (`pnpm`)

```bash
pnpm exec nx run-many -t lint typecheck build --projects=@floripa-dignidade/social-media --parallel=1
```
