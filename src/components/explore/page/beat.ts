// Nhịp vẽ của trang Khám phá.
//
// (23/12/2026, đo trên iPhone của chủ dự án: cảnh nào cũng 33 ms một hình, trong khi mã chỉ tốn 3 ms) iPhone bật chế độ tiết kiệm pin thì WebKit chỉ
// gọi `requestAnimationFrame`, và chỉ ghép hình lên màn, 30 lần mỗi giây; trang thì vẫn cuộn 60 nhịp → máy 3D khựng theo tay khách. Đủ 60 hình
// cần cả hai việc:
//   - vẽ vào `OffscreenCanvas` (`detach`): hình lên thẳng lớp của nó, không đợi lượt ghép hình của trang;
//   - thêm một nhịp vào giữa hai nhịp của WebKit, do worker bấm giờ (đồng hồ của chính trang cũng bị giãn tới 30 ms).
// Bật chế độ này trên máy ảo để kiểm: docs/decisions/ADR-0006, quyết định 9.

/** Nhịp xen giữa đứng cách nhịp của WebKit bao lâu. */
const HALF = 1000 / 60;
/** Mã dựng một hình lâu hơn chừng này (ms) thì không xen thêm nhịp: máy không kịp, trang cuộn nặng tay. */
const HEAVY = 9;
/** Đo mấy khoảng giữa hai nhịp lúc trang vừa mở. */
const SAMPLES = 6;

export type Clock = {
  listen: (run: () => void) => void;
  /** Gọi lại sau từng này mili giây. */
  ring: (ms: number) => void;
  close: () => void;
};

/** Đồng hồ chạy ngoài trang, không bị chế độ tiết kiệm pin giãn ra. */
export function createClock(): Clock | null {
  try {
    const code = 'let id;onmessage=(e)=>{clearTimeout(id);id=setTimeout(()=>postMessage(0),e.data)}';
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
    const worker = new Worker(url);
    return {
      listen: (run) => {
        worker.onmessage = run;
      },
      ring: (ms) => worker.postMessage(Math.max(ms, 0)),
      close: () => {
        worker.terminate();
        URL.revokeObjectURL(url);
      },
    };
  } catch {
    return null;
  }
}

/** Khung vẽ không đợi lượt ghép hình của trang; máy chưa có (iOS 16) → null. */
export function detach(canvas: HTMLCanvasElement): OffscreenCanvas | null {
  if (typeof OffscreenCanvas === 'undefined' || !canvas.transferControlToOffscreen) return null;
  const gl = new OffscreenCanvas(1, 1).getContext('webgl2');
  if (!gl) return null;
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return canvas.transferControlToOffscreen();
}

/** Khoảng cách giữa các nhịp đầu tiên của trang. Màn đang khuất thì không có nhịp → không đợi mãi. */
export const sampleGaps = () =>
  new Promise<number[]>((done) => {
    const gaps: number[] = [];
    let last = 0;
    const step = (t: number) => {
      if (last) gaps.push(t - last);
      last = t;
      if (gaps.length < SAMPLES) requestAnimationFrame(step);
      else done(gaps);
    };
    requestAnimationFrame(step);
    setTimeout(() => done(gaps), 800);
  });

/**
 * WebKit đang giãn nhịp? Xét trung bình: một nhịp gọi muộn thì nhịp sau ngắn lại, từng khoảng lẻ không nói lên gì. Khoảng đầu tiên bỏ đi (trang
 * vừa dựng xong, chưa vào nhịp). Đoán nhầm lúc máy bận cũng không sao: nhịp dày lại thì `createBeat` thôi xen.
 */
export const isHalved = (gaps: readonly number[]) => {
  const steady = gaps.slice(1);
  return steady.length > 2 && steady.reduce((sum, ms) => sum + ms, 0) / steady.length > 28;
};

/** Khung hình lâu hơn chừng này (ms) là trễ; trễ liên tiếp quá `STRAY` khung thì là máy chậm thật, không phải bận chốc lát. */
const LATE = 50;
const STRAY = 2;

/**
 * Mỗi khung hình phim đi bao nhiêu giây. Một hai khung trễ lẻ thì phim chờ, không nhảy cóc. Trễ liên tục thì đi theo giờ thật: chữ trượt theo giờ
 * thật, phim mà chậm hơn thì hình tụt lại sau chữ cả đoạn (thấy trên Android ảo lúc máy bận: vài hình mỗi giây).
 */
export function createStride() {
  let late = 0;
  return (ms: number): { dt: number; slow: boolean } => {
    late = ms > LATE ? late + 1 : 0;
    const slow = late > STRAY;
    return { dt: Math.min(Math.max(ms, 1), slow ? 400 : LATE) / 1000, slow };
  };
}

export type Beat = {
  /** Xin khung hình kế tiếp. `calm`: chỉ còn sóng và đèn tự chuyển động, nhịp thưa là đủ. */
  next: (calm?: boolean) => void;
  stop: () => void;
};

type Env = {
  request: (run: (t: number) => void) => number;
  cancel: (id: number) => void;
  now: () => number;
};
const browser: Env = {
  request: (run) => requestAnimationFrame(run),
  cancel: (id) => cancelAnimationFrame(id),
  now: () => performance.now(),
};

/** `clock` = null: vẽ theo nhịp của trình duyệt như thường. */
export function createBeat(run: (t: number) => void, clock: Clock | null, env: Env = browser): Beat {
  let id = 0;
  let at = 0;
  let load = 0;
  let halved = clock !== null;
  let wanted = false;
  let quiet = false;
  let between = false;

  const draw = (t: number) => {
    wanted = false;
    const began = env.now();
    run(t);
    load += (env.now() - began - load) * 0.2;
  };
  const tick = (t: number) => {
    id = 0;
    const gap = t - at;
    // Khách tắt chế độ tiết kiệm pin giữa chừng: nhịp của trình duyệt dày lại, thôi xen.
    if (gap < 25) halved = false;
    else if (gap < 45) halved = clock !== null;
    at = t;
    between = false;
    if (!wanted) return;
    draw(t);
    if (clock && halved && wanted && !quiet && load < HEAVY) {
      between = true;
      clock.ring(at + HALF - env.now());
    }
  };
  clock?.listen(() => {
    if (!between || !wanted) return;
    between = false;
    draw(at + HALF);
  });

  return {
    next(calm = false) {
      wanted = true;
      quiet = calm;
      id ||= env.request(tick);
    },
    stop() {
      wanted = between = false;
      env.cancel(id);
      clock?.close();
    },
  };
}
