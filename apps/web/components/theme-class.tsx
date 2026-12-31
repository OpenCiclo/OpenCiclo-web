"use client";

import { useEffect } from "react";

import { IS_NATIVE_APP } from "@/lib/app-target";
import { applyColorScheme, pageColors } from "@/lib/client/color-scheme";
import { useCiclo } from "@/lib/client/ciclo-context";
import { useEntryLook } from "@/lib/client/entry-look";

export function ThemeClass() {
  const { colorScheme } = useCiclo();
  const entry = useEntryLook();

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => applyColorScheme(colorScheme, media.matches, entry);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [colorScheme, entry]);

  // The phone draws its own bars (and iOS its keyboard) for its light or dark
  // mode: tell it when Settings picks the other one, and which page colour goes
  // with each (Android paints its bars with it). Only looks, so a failure
  // changes nothing.
  useEffect(() => {
    if (!IS_NATIVE_APP) return;
    void import("@/lib/client/device-storage")
      .then(({ deviceVault }) => deviceVault.setAppearance({ scheme: colorScheme, ...pageColors(entry) }))
      .catch(() => {});
  }, [colorScheme, entry]);

  return null;
}
