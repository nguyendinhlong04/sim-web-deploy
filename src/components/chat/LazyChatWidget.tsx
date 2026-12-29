"use client";

import dynamic from "next/dynamic";

/** The chat loads in the browser only, after the page itself. */
export default dynamic(() => import("./ChatWidget"), { ssr: false });
