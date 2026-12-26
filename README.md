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

## Google Analytics

Set `NEXT_PUBLIC_GA_ID` (`G-...`) to count page views, `order_click` and
`chat_click`. Without it no tracking script is loaded.
