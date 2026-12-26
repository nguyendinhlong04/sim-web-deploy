'use client';

import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';

import type { ExploreCopy, SceneCopy } from '../copy/types';
import type { PriceBoard } from '../price';
import { FILMS, type Device, type SceneId } from '../script';
import { bind } from '../text';
import { cssOf } from './css';
import type { Player, Tone } from './player';
import { Clauses, wordsOf, type Words } from './words';

export type View = {
  /** Khách bật "Giảm chuyển động": trang cuộn tự do, mỗi đoạn một hình đứng yên. */
  still: boolean;
  density: number;
  today: number;
  /** `PlayerOptions.at` */
  at: number;
};

export type ExplorePageProps = {
  device: Device;
  lang: string;
  copy: ExploreCopy;
  /** Chữ và số của đoạn giá — dựng từ sản phẩm ở `price.ts`. */
  price: PriceBoard;
  /** "Lăn chuột xuống…" cho máy tính; điện thoại dùng `copy.scrollHint`. */
  wheelHint: string;
  /** Chỉ biết ở trình duyệt; null = HTML từ máy chủ, chưa dựng 3D. */
  view: View | null;
  onReady: () => void;
  onTone: (tone: Tone) => void;
  onChoose: (productId: number) => void;
};

/**
 * Trang Khám phá (L13 / DOCK), chép từ app khách (`src/features/explore` của repo app, ADR-0006). Chữ do React dựng (có sẵn trong HTML), vuốt và
 * hình 3D do `player`, tải riêng sau khi trang hiện.
 */
export default function ExplorePage(props: ExplorePageProps) {
  const { device, lang } = props;
  const still = props.view?.still ?? false;
  const { copy, price } = useMemo(
    () => bind({ copy: props.copy, price: props.price }),
    [props.copy, props.price],
  );
  const words = useMemo(() => wordsOf(lang, still), [lang, still]);
  const root = useRef<HTMLDivElement>(null);
  const player = useRef<Player | null>(null);
  const latest = useRef(props);
  // Bộ phận đang xem chỉ báo cho khối "Cận cảnh": cả trang không phải dựng lại giữa lúc khách cuộn.
  const hearRef = useRef<(part: number) => void>(() => {});
  const [flat, setFlat] = useState(false);
  const css = useMemo(() => cssOf(lang), [lang]);
  useEffect(() => {
    latest.current = props;
  });

  useEffect(() => {
    const p = latest.current;
    const { view } = p;
    if (!view) return;
    let gone = false;
    document.documentElement.lang = p.lang;
    import('./player')
      .then(({ createPlayer }) => {
        if (gone) return null;
        return createPlayer({
          root: root.current!,
          device: p.device,
          lang: p.lang,
          copy: p.copy,
          top: 0,
          ...view,
          onReady: () => latest.current.onReady(),
          onTone: (tone) => latest.current.onTone(tone),
          onTick: () => {},
          onScene: () => {},
          onPart: (part) => hearRef.current(part),
        });
      })
      .then(
        (made) => {
          if (gone) made?.dispose();
          else player.current = made;
        },
        (error: unknown) => {
          if (gone) return;
          console.warn('[explore]', error);
          setFlat(true);
          latest.current.onReady();
        },
      );
    return () => {
      gone = true;
      player.current?.dispose();
      player.current = null;
    };
  }, []);

  const { scenes } = FILMS[device];
  const titleOf = (id: SceneId) => (id.endsWith('-price') ? price.title : copy.scenes[id].title);
  return (
    <div
      id="explore"
      ref={root}
      lang={lang}
      className={[still && 'still', flat && 'flat'].filter(Boolean).join(' ')}
      style={{ ['--top' as string]: '0px' }}>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="veil night" aria-hidden="true" />
      {flat ? <p className="nogl">{copy.noStage}</p> : null}
      <div id="hold">
        <canvas id="view" />
        <div id="stage" role="img" aria-label={copy.stageLabel}>
          <div id="marks" aria-hidden="true">
            <b data-m="tall">{copy.tags.tall}</b>
            <b data-m="wide">{copy.tags.wide}</b>
            <b data-m="deep">{copy.tags.deep}</b>
            <b data-m="count" />
            <b data-m="lamp">
              <i />
              <span />
            </b>
          </div>
          <p id="hint" aria-hidden="true">
            {copy.turnHint}
          </p>
        </div>
      </div>
      <div id="script">
        {scenes.map(([id, length], i) => {
          const c: SceneCopy = copy.scenes[id];
          const Title = i === 0 ? 'h1' : 'h2';
          const end = i === scenes.length - 1;
          return (
            <article
              key={id}
              data-scene={id}
              style={{ minHeight: end ? `calc(var(--page) - var(--stage) + ${length}vh)` : `${length}vh` }}>
              <div className="say">
                <Title>
                  <Clauses text={titleOf(id)} words={words} />
                </Title>
                <div>
                  {c.body ? <p>{words.of(c.body)}</p> : null}
                  {c.days ? (
                    <ol className="days" role="list">
                      {c.days.map((d, j) => (
                        <li key={d.name} role="listitem" aria-current={j ? undefined : 'step'}>
                          <b>{d.name}</b>
                          <span>{words.of(d.text)}</span>
                        </li>
                      ))}
                    </ol>
                  ) : null}
                  {id.endsWith('-close') ? (
                    <Parts
                      list={copy.parts[device]}
                      label={copy.partsLabel}
                      still={still}
                      words={words}
                      hearRef={hearRef}
                      onPick={(j) => player.current?.focus(j)}
                    />
                  ) : null}
                  {end ? (
                    <Price price={price} keep={copy.price.keep} words={words} onChoose={props.onChoose} />
                  ) : null}
                  {i === 0 && !still ? (
                    <p className="cue">
                      {(['swipe', 'wheel'] as const).map((way) => (
                        <span key={way} className={way}>
                          <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="m18 15-6-6-6 6" />
                          </svg>
                          {way === 'swipe' ? copy.scrollHint : props.wheelHint}
                        </span>
                      ))}
                    </p>
                  ) : null}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/** "Cận cảnh": nút và lời luôn là của bộ phận máy quay đang nhìn (`hearRef`); chạm nút → trang tới bộ phận đó. */
function Parts({
  list,
  label,
  still,
  words,
  hearRef,
  onPick,
}: {
  list: readonly { name: string; text: string }[];
  label: string;
  still: boolean;
  words: Words;
  hearRef: MutableRefObject<(part: number) => void>;
  onPick: (part: number) => void;
}) {
  const [part, setPart] = useState(0);
  const chips = useRef<HTMLDivElement>(null);
  useEffect(() => {
    hearRef.current = setPart;
  }, [hearRef]);
  useEffect(() => {
    // Hàng nút tự lăn cho nút đang chọn vào giữa. Không dùng `scrollIntoView`: nó kéo cả trang, ngắt quãng khách đang cuộn.
    const row = chips.current;
    const chip = row?.children[part] as HTMLElement | undefined;
    if (row && chip)
      row.scrollTo({
        left: chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2,
        behavior: still ? 'auto' : 'smooth',
      });
  }, [part, still]);
  return (
    <div className="parts">
      <div className="chips" role="group" aria-label={label} ref={chips}>
        {list.map((x, j) => (
          <button key={x.name} type="button" aria-pressed={part === j} onClick={() => onPick(j)}>
            {x.name}
          </button>
        ))}
      </div>
      <div className="texts" aria-live="polite">
        {list.map((x, j) => (
          <p key={x.name} className={part === j ? 'on' : undefined}>
            {words.of(x.text)}
          </p>
        ))}
      </div>
    </div>
  );
}

/** Đoạn giá: số tiền trả lúc nhận máy ở tiêu đề, rồi từng hình thức mua như ở Chi tiết sản phẩm. */
function Price({
  price,
  keep,
  words,
  onChoose,
}: {
  price: PriceBoard;
  keep: readonly string[];
  words: Words;
  onChoose: (productId: number) => void;
}) {
  return (
    <>
      {price.old ? (
        <p className="was">
          <s>{price.old}</s>
          <em>{price.off}</em>
        </p>
      ) : null}
      <ul className="keep" role="list">
        {keep.map((x) => (
          <li key={x} role="listitem">
            {words.of(x)}
          </li>
        ))}
      </ul>
      <div className="plans">
        {price.plans.map((x) => (
          <button key={x.id} type="button" onClick={() => void onChoose(x.id)}>
            <span className="what">
              <b>{words.of(x.label)}</b>
              {x.sub ? <small>{words.of(x.sub)}</small> : null}
            </span>
            <span className="cost">
              <span>
                <b>{x.price}</b>
                {x.unit}
              </span>
              {x.save ? <em>{x.save}</em> : x.old ? <s>{x.old}</s> : null}
            </span>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        ))}
      </div>
    </>
  );
}
