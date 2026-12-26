'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ExploreCopy } from './copy';
import ExplorePage, { type View } from './page/ExplorePage';
import type { Tone } from './page/player';
import type { PriceBoard } from './price';
import type { Device } from './script';

type Props = {
  device: Device;
  lang: string;
  copy: ExploreCopy;
  price: PriceBoard;
  /** Trang của sản phẩm đang xem, và của từng hình thức mua. */
  productUrl: string;
  planUrls: Record<number, string>;
};

/** 0 giờ UTC của ngày hôm nay ở Tokyo. */
const tokyoToday = () =>
  Date.parse(new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' }).format(new Date()));

/** Khung quanh trang 3D: nút đóng, thanh giá, lớp chờ. */
export default function ExploreScreen({ device, lang, copy, price, productUrl, planUrls }: Props) {
  const t = useTranslations('Explore');
  const router = useRouter();
  const [view, setView] = useState<View | null>(null);
  const [ready, setReady] = useState(false);
  const [night, setNight] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const start = () => {
      setReady(false);
      setView({
        still: motion.matches,
        // `?at=5.2`: mở thẳng 20% của đoạn thứ sáu, để chụp ảnh kiểm.
        at: Number(new URLSearchParams(window.location.search).get('at')) || 0,
        density: Math.min(window.devicePixelRatio, 2),
        today: tokyoToday(),
      });
    };
    start();
    motion.addEventListener('change', start);
    return () => motion.removeEventListener('change', start);
  }, []);

  const onReady = useCallback(() => setReady(true), []);
  const onTone = useCallback((tone: Tone) => setNight(tone.ground === 'night'), []);
  const onChoose = useCallback(
    (id: number) => router.replace(planUrls[id] ?? productUrl),
    [router, planUrls, productUrl],
  );
  return (
    <>
      <ExplorePage
        key={String(view?.still)}
        view={view}
        device={device}
        lang={lang}
        copy={copy}
        price={price}
        wheelHint={t('scroll')}
        onReady={onReady}
        onTone={onTone}
        onChoose={onChoose}
      />
      <div
        role="status"
        className={`fixed inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-[#8AA9CF] text-sm font-semibold text-white transition-opacity duration-200 ${
          ready ? 'pointer-events-none opacity-0' : ''
        }`}>
        {!ready && (
          <>
            <Loader2 className="h-6 w-6 motion-safe:animate-spin" strokeWidth={2} aria-hidden />
            {t('loading')}
          </>
        )}
      </div>
      <div
        className={`fixed inset-x-0 bottom-0 z-50 h-[var(--bar)] border-t pb-[env(safe-area-inset-bottom)] transition-colors duration-200 ${
          night ? 'border-[#26345E] bg-[#0A1230] text-white' : 'border-line bg-white text-ink'
        }`}>
        <div className="mx-auto flex h-full max-w-[724px] items-center gap-3 px-5 sm:px-8">
          <div className="min-w-0 flex-1">
            <div className={`truncate text-[13px] ${night ? 'text-[#C5D1EA]' : 'text-ink-2'}`}>
              {price.lead.label}
            </div>
            <div className="text-lg font-semibold leading-tight tracking-[-.02em]">
              {price.lead.price}
              {price.lead.unit}
            </div>
          </div>
          <Link
            href={productUrl}
            replace
            className="shrink-0 rounded-[13px] bg-accent px-5 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-accent-dark">
            {t('choose')}
          </Link>
        </div>
      </div>
      <Link
        href={productUrl}
        replace
        aria-label={t('close')}
        className="fixed left-3 top-3 z-50 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-ink shadow-pop transition-colors hover:bg-white">
        <X className="h-5 w-5" strokeWidth={2.4} />
      </Link>
    </>
  );
}
