// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

"use client";

import dynamic from "next/dynamic";

const SeasonPlayground = dynamic(
  () => import("./season-playground").then((mod) => mod.SeasonPlayground),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-dvh bg-background" suppressHydrationWarning />
    ),
  },
);

export function SeasonPlaygroundClient() {
  return <SeasonPlayground />;
}
