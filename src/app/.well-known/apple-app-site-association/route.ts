import { IOS_APP_ID } from "@/lib/app-links";

export const dynamic = "force-static";

/** Lets iPhones open links to these pages straight in the customer app. */
export function GET() {
  return Response.json({
    applinks: {
      details: [
        {
          appIDs: [IOS_APP_ID],
          components: [
            { "/": "/*/san-pham/*/*", comment: "Product" },
            { "/": "/*/tin-tuc/*", comment: "Article" },
            { "/": "/*/su-kien/*", comment: "Event" },
          ],
        },
      ],
    },
  });
}
