# Actualización Incremental: Nivelación de Complejidad OAuth y Tipado BCP 47 (`apps/floripa-dignidade`)

**Fecha:** `2026-12-03 17-10` (`America/Sao_Paulo`)  
**Alcance:** `apps/floripa-dignidade/src/app/{api/auth/oauth/**, [locale]/transparencia/components/TransparencyHeroCarouselSlide.tsx}`

---

## Resumen de Cambios Aplicados

1. **`OAuthStateCookieHelpers.ts` & `start/route.ts`:** `ResolveSafeOAuthLocaleLiteral` tipado como
   `TSupportedLocale`, resolviendo el error `TS2322` en `start/route.ts`.
2. **`TransparencyHeroCarouselSlide.tsx`:** Extraídos sub-átomos puros `HeroSlideCoverImage` y
   `HeroSlideActionLinks` reduciendo la complejidad del componente a `<= 3`.
3. **`OAuthProviderRegistry.ts`:** Desacoplado el mapa en 4 constructores dedicados
   (`buildGoogleProviderConfigAction`, `buildAppleProviderConfigAction`,
   `buildFacebookProviderConfigAction`, `buildGovBrProviderConfigAction`) con complejidad `<= 3`.
4. **`OAuthProviderExchange.ts`:** Extraídos `executeTokenEndpointExchangeAction`,
   `validateOidcNonceIntegrityAction` y `resolveSubjectIdentifierAction`, reduciendo la complejidad
   a `<= 4`.
5. **`ExecuteOAuthCallback.ts`:** Creado `ResolveOrProvisionFederatedCitizen.ts` (`<= 150` líneas)
   para el aprovisionamiento/vinculación de identidades y atomizadas las guardas de callback y CSRF,
   dejando `ExecuteOAuthCallback.ts` en `<= 150` líneas y complejidad `<= 4`.
