'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { Rotate3d } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { DEVICE_NAME } from './device';
import type { Device } from './script';

/** Phim ngang, khung ảnh vuông: dời khung cho máy nằm trọn, nút không đè lên máy. */
const CROP: Record<Device, string> = { l13: 'object-[48%_50%]', dock: 'object-[77%_50%]' };

/** Hình đầu của khung ảnh L13 / DOCK: phim máy xoay một vòng (kết xuất từ mô hình 3D trong repo app), bấm là mở trang Khám phá. */
export default function ExploreTeaser({ device, href }: { device: Device; href: string }) {
  const t = useTranslations('Explore');
  const film = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    // Khách bật "Giảm chuyển động" thì chỉ có hình đứng yên. Trình duyệt chặn tự phát (tiết kiệm pin) cũng vậy.
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) film.current?.play().catch(() => {});
  }, []);

  return (
    <Link href={href} className="group absolute inset-0 block">
      <video
        ref={film}
        src={`/explore/${device}.mp4`}
        poster={`/explore/${device}.jpg`}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden
        className={`h-full w-full object-cover ${CROP[device]}`}
      />
      <span className="absolute bottom-4 left-4 flex max-w-[calc(100%-2rem)] items-center gap-2 rounded-full bg-white py-2.5 pl-3.5 pr-4 text-sm font-semibold text-accent shadow-pop transition-colors group-hover:bg-accent group-hover:text-white">
        <Rotate3d className="h-[18px] w-[18px] shrink-0" strokeWidth={2} aria-hidden />
        {t('open', { name: DEVICE_NAME[device] })}
      </span>
    </Link>
  );
}
