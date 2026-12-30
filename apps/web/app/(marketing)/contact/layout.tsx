// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contacto — OpenCiclo",
  description: "Ponte en contacto con el equipo de OpenCiclo a través de GitHub.",
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
