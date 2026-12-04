'use client';

/**
 * @file apps/floripa-dignidade/src/app/[locale]/transparencia/components/TransparencyHeroCarouselSlide.tsx
 * @section Transparency Gazette UI - Hero Carousel Slide (Atom)
 * @description Renderiza una diapositiva individual del Hero Carrusel editorial con
 * transición GPU `translateX(±24px)` en curva `cubic-bezier(0.16, 1, 0.3, 1)` y fundido
 * suave suprimido ante `prefers-reduced-motion`, imagen optimizada AVIF/WebP, velo WCAG AAA
 * (>= 7:1) y aislamiento accesible (`inert` / `aria-hidden`).
 *
 * Protocolo OEDP-V18.1 - Reference Architecture (Source-First & ADR 0035).
 * Normas: ISO/IEC 11179 (Nomenclatura Prosa), ISO/IEC 25010 y W3C WCAG 2.2 AAA.
 *
 * @author Raz Podestá - MetaShark Tech
 * @license UNLICENSED
 */

import { ShieldCheck } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type React from 'react';

import type {
  ITransparencyHeroCarouselI18n,
  ITransparencyNewsArticleI18n,
} from '../i18n/schemas/TransparencyPage.i18n.schema';
import { TransparencyEditorialStatusBadge } from './TransparencyEditorialStatusBadge';

export interface ITransparencyHeroCarouselSlideProperties {
  readonly slideItemSnapshot: ITransparencyNewsArticleI18n;
  readonly slideIndexNumeric: number;
  readonly activeSlideIndexNumeric?: number;
  readonly totalSlidesCountQuantity: number;
  readonly isCurrentSlideActiveBoolean: boolean;
  readonly shouldAnimateSlideMotionBoolean?: boolean;
  readonly carouselDictionary: ITransparencyHeroCarouselI18n;
  readonly activeLocaleLiteral: string;
  readonly statusLabelsDictionary: Readonly<Record<string, string>>;
}

interface IHeroSlideCoverImageProperties {
  readonly coverImageUrlLiteral?: string | null;
  readonly headlineLiteral: string;
  readonly coverImageAltLiteral?: string | null;
  readonly isPrimaryHeroSlideBoolean: boolean;
}

interface IHeroSlideActionLinksProperties {
  readonly localizedTargetPathnameLiteral: string;
  readonly activeLocaleLiteral: string;
  readonly readMoreLabelLiteral: string;
  readonly viewInObservatoryLabelLiteral: string;
}

const resolveLocalizedTargetHref = (
  rawPathLiteral: string,
  activeLocaleLiteral: string,
): string => {
  const trimmedPathLiteral = rawPathLiteral.trim();
  if (trimmedPathLiteral === '' || trimmedPathLiteral === '/') {
    return `/${activeLocaleLiteral}`;
  }
  if (trimmedPathLiteral.startsWith(`/${activeLocaleLiteral}`)) {
    return trimmedPathLiteral;
  }
  const normalizedSeparator = trimmedPathLiteral.startsWith('/') ? '' : '/';
  return `/${activeLocaleLiteral}${normalizedSeparator}${trimmedPathLiteral}`;
};

const resolveSlideTransformClassLiteral = (
  slideIndexNumeric: number,
  activeSlideIndexNumeric: number,
  totalSlidesCountQuantity: number,
  isCurrentSlideActiveBoolean: boolean,
  shouldAnimateSlideMotionBoolean: boolean,
): string => {
  if (!shouldAnimateSlideMotionBoolean || isCurrentSlideActiveBoolean) {
    return 'translate-x-0';
  }

  const backwardDistanceQuantity =
    (activeSlideIndexNumeric - slideIndexNumeric + totalSlidesCountQuantity) %
    totalSlidesCountQuantity;
  const isPositionedBeforeActiveBoolean =
    backwardDistanceQuantity > 0 &&
    backwardDistanceQuantity <= Math.floor(totalSlidesCountQuantity / 2);

  return isPositionedBeforeActiveBoolean ? '-translate-x-[24px]' : 'translate-x-[24px]';
};

const HeroSlideCoverImage: React.FC<IHeroSlideCoverImageProperties> = ({
  coverImageUrlLiteral,
  headlineLiteral,
  coverImageAltLiteral,
  isPrimaryHeroSlideBoolean,
}) => {
  if (coverImageUrlLiteral) {
    return (
      <Image
        src={coverImageUrlLiteral}
        alt={coverImageAltLiteral ?? headlineLiteral}
        fill
        loading={isPrimaryHeroSlideBoolean ? 'eager' : 'lazy'}
        fetchPriority={isPrimaryHeroSlideBoolean ? 'high' : 'auto'}
        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 90vw, 1280px"
        className="object-cover"
      />
    );
  }

  return (
    <div
      className="absolute inset-0 bg-gradient-to-br from-navy-950 via-navy-900 to-slate-900"
      aria-hidden="true"
    />
  );
};

const HeroSlideActionLinks: React.FC<IHeroSlideActionLinksProperties> = ({
  localizedTargetPathnameLiteral,
  activeLocaleLiteral,
  readMoreLabelLiteral,
  viewInObservatoryLabelLiteral,
}) => (
  <div className="flex flex-wrap items-center gap-4">
    <Link
      href={{ pathname: localizedTargetPathnameLiteral }}
      className="min-h-[48px] px-8 py-3.5 rounded-full bg-amber-500 text-navy-950 font-black text-sm uppercase tracking-wider hover:bg-amber-400 transition-colors flex items-center justify-center gap-2 touch-target-min"
    >
      <span>{readMoreLabelLiteral}</span>
    </Link>

    <Link
      href={{ pathname: `/${activeLocaleLiteral}/observatorio/gastos-publicos` }}
      className="min-h-[48px] px-8 py-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-sm tracking-wide transition-colors flex items-center justify-center gap-2 touch-target-min"
    >
      <ShieldCheck size={18} className="text-amber-400" aria-hidden="true" />
      <span>{viewInObservatoryLabelLiteral}</span>
    </Link>
  </div>
);

/**
 * Renderiza una diapositiva accesible del carrusel Hero de Transparencia Activa.
 *
 * @param propertiesSnapshot - Datos del boletín, estado activo, animación y diccionario localizado.
 * @returns {React.JSX.Element} Diapositiva semántica con contraste AAA y animación GPU 120 FPS.
 */
export const TransparencyHeroCarouselSlide: React.FC<ITransparencyHeroCarouselSlideProperties> = ({
  slideItemSnapshot,
  slideIndexNumeric,
  activeSlideIndexNumeric = 0,
  totalSlidesCountQuantity,
  isCurrentSlideActiveBoolean,
  shouldAnimateSlideMotionBoolean = true,
  carouselDictionary,
  activeLocaleLiteral,
  statusLabelsDictionary,
}) => {
  const isPrimaryHeroSlideBoolean = slideIndexNumeric === 0;
  const slidePositionLabelLiteral = carouselDictionary.slidePositionTemplateLiteral
    .replace('{current}', String(slideIndexNumeric + 1))
    .replace('{total}', String(totalSlidesCountQuantity));

  const localizedTargetPathnameLiteral = resolveLocalizedTargetHref(
    slideItemSnapshot.targetActionPathLiteral,
    activeLocaleLiteral,
  );

  const motionTransitionClassLiteral = shouldAnimateSlideMotionBoolean
    ? 'transform-gpu transition-[opacity,transform] duration-[650ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none motion-reduce:transform-none'
    : 'transition-none transform-none';

  const slideTransformOffsetClassLiteral = resolveSlideTransformClassLiteral(
    slideIndexNumeric,
    activeSlideIndexNumeric,
    totalSlidesCountQuantity,
    isCurrentSlideActiveBoolean,
    shouldAnimateSlideMotionBoolean,
  );

  return (
    <article
      role="group"
      aria-roledescription={carouselDictionary.slideRoleDescriptionLiteral}
      aria-label={slidePositionLabelLiteral}
      aria-hidden={!isCurrentSlideActiveBoolean}
      inert={!isCurrentSlideActiveBoolean ? true : undefined}
      className={`absolute inset-0 ${motionTransitionClassLiteral} ${slideTransformOffsetClassLiteral} ${
        isCurrentSlideActiveBoolean
          ? 'opacity-100 z-20 pointer-events-auto'
          : 'opacity-0 z-10 pointer-events-none'
      }`}
    >
      <HeroSlideCoverImage
        coverImageUrlLiteral={slideItemSnapshot.coverImageUrlLiteral}
        headlineLiteral={slideItemSnapshot.headlineLiteral}
        coverImageAltLiteral={slideItemSnapshot.coverImageAltLiteral}
        isPrimaryHeroSlideBoolean={isPrimaryHeroSlideBoolean}
      />

      <div
        className="absolute inset-0 bg-gradient-to-t from-[#001E3D] via-[#002244]/85 to-[#002244]/65 z-10"
        aria-hidden="true"
      />

      <div className="relative z-20 flex flex-col justify-end p-8 md:p-14 lg:p-16 h-full max-w-4xl">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <TransparencyEditorialStatusBadge
            verificationStatusLiteral={slideItemSnapshot.verificationStatusLiteral}
            statusLabelLiteral={
              statusLabelsDictionary[slideItemSnapshot.verificationStatusLiteral] ??
              slideItemSnapshot.verificationStatusLiteral
            }
          />
          <span className="text-xs font-mono text-slate-300">
            {slideItemSnapshot.publishedDateIsoLiteral} • {slideItemSnapshot.sourceReferenceLiteral}
          </span>
        </div>

        <h2 className="text-2xl md:text-4xl lg:text-5xl font-black font-display tracking-tight text-white mb-4 line-clamp-3 leading-tight">
          {slideItemSnapshot.headlineLiteral}
        </h2>

        <p className="text-sm md:text-base text-slate-200 line-clamp-3 max-w-3xl mb-8 leading-relaxed font-medium">
          {slideItemSnapshot.summaryLiteral}
        </p>

        <HeroSlideActionLinks
          localizedTargetPathnameLiteral={localizedTargetPathnameLiteral}
          activeLocaleLiteral={activeLocaleLiteral}
          readMoreLabelLiteral={carouselDictionary.readMoreLabelLiteral}
          viewInObservatoryLabelLiteral={carouselDictionary.viewInObservatoryLabelLiteral}
        />
      </div>
    </article>
  );
};
