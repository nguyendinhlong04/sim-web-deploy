// Đặt chữ lên trang sao cho xuống dòng đúng chỗ ở mọi ngôn ngữ (`text.ts`). Khối con trong câu làm trình đọc màn hình đọc rời từng mảnh → khi nó bật
// (`plain`) thì trang để chữ trơn.
import { Fragment, type ReactNode } from 'react';

import { clauses, phrases, pieces } from '../text';
import { typeOf } from './type';

export type Words = {
  plain: boolean;
  /** Dấu nối giữa hai vế của tiêu đề: tiếng Nhật không có dấu cách. */
  glue: string;
  of: (text: string) => ReactNode;
};

export function wordsOf(lang: string, plain: boolean): Words {
  const { whole } = typeOf(lang);
  return {
    plain,
    glue: lang === 'ja' ? '' : ' ',
    of: (text) => {
      if (plain) return text;
      const [parts, keep, kind] =
        lang === 'ja'
          ? [phrases(text), (part: string) => part !== ' ', 'p']
          : [pieces(text, whole), (_: string, i: number) => i % 2 === 1, 'w'];
      return parts.map((part, i) =>
        keep(part, i) ? (
          <span key={i} className={kind}>
            {part}
          </span>
        ) : (
          part
        ),
      );
    },
  };
}

/** Tiêu đề: mỗi vế một khối, xuống dòng giữa hai vế trước rồi mới tới trong vế. */
export function Clauses({ text, words }: { text: string; words: Words }) {
  if (words.plain) return text;
  return clauses(text).map((clause, i) => (
    <Fragment key={i}>
      {i ? words.glue : null}
      <span>
        {clause.length > 1
          ? clause.map((phrase, j) => (
              <Fragment key={j}>
                {j ? ' ' : null}
                <span>{words.of(phrase)}</span>
              </Fragment>
            ))
          : words.of(clause[0])}
      </span>
    </Fragment>
  ));
}
