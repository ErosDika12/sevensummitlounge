"use client";

import dynamic from "next/dynamic";

/** Loads the onboarding flow (and the motion library) only when it is actually shown. */
export const FindYourTableLazy = dynamic(() => import("./FindYourTable").then((m) => m.FindYourTable), {
  ssr: false,
  loading: () => <div className="fyt" style={{ minHeight: 220 }} aria-hidden="true" />,
});
