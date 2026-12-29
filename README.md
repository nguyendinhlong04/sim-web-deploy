# skymobile.jp

Next.js 14 (App Router) website in 9 languages. It has no database: products,
prices, promotions, news, events, FAQs and company details all come from the
SimCard backend, through the same `/api/app/*` endpoints as the customer app
(`docs/mobile-app/API-CONTRACT.md` in the SimCard repository). Staff edit
everything in SimCard; the site follows within 1 to 5 minutes.

- `src/lib/simcard.ts`: every SimCard request and its types. Prices are never
  calculated here.
- `src/app/api/simcard`: relays the electricity comparison and the fibre area
  check, which SimCard does not accept directly from this site's browser code.
- Orders are not taken on the site: the buttons open the customer app or chat.
- `src/messages`: interface text, one file per language.

```bash
npm install
npm run dev    # http://localhost:3000
npm run build  # needs no connection to SimCard
```

Settings are listed in `.env.example`.

The site runs on the company's own server, next to SimCard. Merging into `main`
puts a new version online by itself: see `deploy/README.md`.

## Shared links

The customer app shares links to three kinds of pages here: products
(`/<lang>/san-pham/<group>/<id>`), articles (`/<lang>/tin-tuc/<slug>`) and
events (`/<lang>/su-kien/<id>`). Ids and slugs are the ones the app uses.

- `/api/og/share/<kind>/<lang>/<id>` draws the picture Facebook, Zalo, LINE…
  show (`src/lib/share-card.ts`). No prices: old posts keep their picture.
- `?ref=<code>` is the referral code of the customer who shared the link. The
  visitor sees it on the page and it is passed on when the app opens.
- `/<lang>/qua/<code>` shows a lucky-spin gift a customer shared. SimCard hands
  out the link, the text (`/qua/<code>.json`) and the picture.
- `/.well-known/*` lets phones open these links straight in the app. Android
  also needs `ANDROID_CERT_SHA256` (see `.env.example`). The app has the same
  three paths in its `app.config.ts` and `src/shared/utils/webLinks.ts`.

## Google Analytics

Set `NEXT_PUBLIC_GA_ID` (`G-...`) to count page views, `order_click` and
`chat_click`. Without it no tracking script is loaded.
