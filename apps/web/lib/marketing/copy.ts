// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

// The landing's copy in Spanish and English. Other languages live in
// lib/locales/<tag>.ts; read any language with `marketingCopy` from
// lib/marketing/locale.ts. Translations keep every `href`, `icon` and `key`.

import { MARKETING_LINKS } from "./links";

export { MARKETING_LINKS };

// Contact details the owner still has to choose. Each one fills every page that
// needs it from here (the privacy policy, /delete-account). While a value is
// null, those pages leave out the sentences that need it.

/** Who is responsible for personal data under the GDPR (the "controller"). */
export type Controller = {
  /** Legal name: a person or an organisation. */
  name: string;
  /** Postal address, on one line. */
  address: string;
};

/**
 * The controller. Null until the owner chooses a personal or an organisation
 * Google Play account. While null, the privacy policy leaves the name and
 * address out.
 */
export const CONTROLLER: Controller | null = null;

/**
 * Public mailbox for privacy requests: questions, rights, and deleting an
 * account whose password and phrase are lost. Null until it exists. While null,
 * the contact sentences point to /contact and /delete-account hides the request
 * by email.
 */
export const PRIVACY_EMAIL: string | null = null;

type NavItem = { label: string; href: string; external?: boolean };

type Feature = { icon: string; title: string; body: string };
type Step = { title: string; body: string };
/** The parts of Ciclo the post-quantum section goes through, in order (site-page.tsx names their algorithms). */
export type QuantumPart = "diary" | "signIn" | "friends" | "connection";
type PhaseLegend = { key: string; label: string };

export type MarketingCopy = {
  brand: string;
  nav: NavItem[];
  openApp: string;
  /** Labels for the menu button on narrow screens. */
  menu: { open: string; close: string };
  hero: {
    eyebrow: string;
    title: string;
    /** The big title: this prefix stays, and the lines after it are typed one by one. */
    titlePrefix: string;
    titleLines: string[];
    subtitle: string;
    subtitleShort: string;
    disclaimer: string;
    ctaPrimary: string;
    ctaSecondary: string;
  };
  preview: {
    cycleDay: string;
    phase: string;
    nextPeriod: string;
    uncertainty: string;
    legend: PhaseLegend[];
    caption: string;
  };
  why: {
    eyebrow: string;
    title: string;
    subtitle: string;
    features: Feature[];
  };
  /** What is post-quantum today. Keep it true: docs/threat-model.md, "Post-quantum". */
  quantum: {
    eyebrow: string;
    title: string;
    body: string;
    parts: Record<QuantumPart, { title: string; body: string }>;
    note: string;
    link: string;
  };
  how: {
    eyebrow: string;
    title: string;
    steps: Step[];
  };
  science: {
    eyebrow: string;
    title: string;
    body: string;
    docsLink: string;
    modelLink: string;
  };
  learn: {
    eyebrow: string;
    title: string;
    subtitle: string;
    cta: string;
  };
  resources: {
    eyebrow: string;
    title: string;
    items: { icon: string; title: string; body: string; href: string; external?: boolean }[];
  };
  finalCta: {
    title: string;
    body: string;
    button: string;
  };
  footer: {
    disclaimer: string;
    license: string;
    links: NavItem[];
  };
  contact: {
    eyebrow: string;
    title: string;
    body: string;
    cards: { icon: string; title: string; body: string; action: string; href: string }[];
    privacyNote: string;
    otherTitle: string;
    otherLinks: NavItem[];
  };
  /** The phone-shaped app demo on the landing. */
  demo: {
    ariaLabel: string;
    sampleNote: string;
    edit: string;
    learnIntro: string;
    read: string;
    settingsNote: string;
  };
};

export const esMarketing: MarketingCopy = {
  brand: "OpenCiclo",
  nav: [
    { label: "Cómo funciona", href: "#como-funciona" },
    { label: "Privacidad", href: "#privacidad" },
    { label: "Aprender", href: "/learn" },
    { label: "Documentación", href: "/help" },
    { label: "GitHub", href: MARKETING_LINKS.github, external: true },
    { label: "Contacto", href: "/contact" },
  ],
  openApp: "Abrir la app",
  menu: { open: "Abrir menú", close: "Cerrar menú" },
  hero: {
    eyebrow: "Código abierto · Privado por diseño",
    title: "Tu ciclo, en tu dispositivo.",
    titlePrefix: "Tu ciclo,",
    titleLines: ["en tu dispositivo.", "privado.", "bajo tu control.", "tuyo."],
    subtitle:
      "OpenCiclo sigue y pronostica tu ciclo menstrual mientras cifra tu diario en tu propio navegador. Sin anuncios, sin rastreo, sin vender tus datos.",
    subtitleShort: "Sigue y pronostica tu ciclo con el diario cifrado en tu navegador. Sin anuncios ni rastreo.",
    disclaimer: "No es un dispositivo médico ni un método anticonceptivo.",
    ctaPrimary: "Abrir la app",
    ctaSecondary: "Ver en GitHub",
  },
  preview: {
    cycleDay: "Día 14 del ciclo",
    phase: "Ovulación estimada",
    nextPeriod: "Próximo periodo en ~14 días",
    uncertainty: "±2 días · incertidumbre baja",
    legend: [
      { key: "menstrual", label: "Menstrual" },
      { key: "follicular", label: "Folicular" },
      { key: "ovulation", label: "Ovulación" },
      { key: "luteal", label: "Lútea" },
    ],
    caption: "Una estimación con su rango, nunca una fecha falsamente exacta.",
  },
  why: {
    eyebrow: "Por qué existe",
    title: "Privacidad de verdad, no como eslogan.",
    subtitle:
      "La mayoría de apps de ciclo viven de tus datos. OpenCiclo hace lo contrario: los datos de salud no salen legibles de tu dispositivo.",
    features: [
      {
        icon: "lock",
        title: "Diario cifrado",
        body: "Tus fechas y notas se cifran en tu navegador con AES-256. Ni nosotras podemos leerlas en el servidor.",
      },
      {
        icon: "eye-off",
        title: "Sin rastreo",
        body: "Nada de analíticas, píxeles de anuncios ni SDKs de terceros que puedan recibir datos de salud.",
      },
      {
        icon: "key-round",
        title: "Modo super privado",
        body: "Entra con correo y contraseña, o sin correo usando una frase de 12 palabras. Tú eliges.",
      },
      {
        icon: "github",
        title: "Código abierto",
        body: "Todo el código se puede auditar: las apps con licencia AGPL-3.0 y la librería de pronóstico con Apache 2.0.",
      },
      {
        icon: "cpu",
        title: "Se calcula en tu dispositivo",
        body: "El pronóstico corre en tu navegador. Tu historial no viaja a ningún servidor para predecir.",
      },
      {
        icon: "download",
        title: "Exporta cuando quieras",
        body: "Descarga tu diario en JSON o CSV, o bórralo por completo cuando lo decidas.",
      },
    ],
  },
  quantum: {
    eyebrow: "Cifrado postcuántico",
    title: "Preparado para los ordenadores cuánticos.",
    body:
      "Un ordenador cuántico lo bastante grande podría romper parte del cifrado que hoy usa Internet, y lo que alguien copie ahora podría abrirse entonces. Ciclo ya usa los algoritmos que el NIST, el instituto de estándares de Estados Unidos, ha publicado para resistirlo.",
    parts: {
      diary: {
        title: "Tu diario",
        body: "Se cifra en tu dispositivo con AES-256 antes de guardarse. No se conoce ningún ataque que lo rompa, ni siquiera con un ordenador cuántico.",
      },
      signIn: {
        title: "Tu entrada",
        body: "Tu dispositivo firma con dos claves, una clásica y otra postcuántica. Las dos salen de la clave que ya tienes: no hay nada nuevo que guardar.",
      },
      friends: {
        title: "Amigas",
        body: "Cada invitación nueva combina dos intercambios de claves. Lo que compartes sigue protegido mientras resista uno de los dos.",
      },
      connection: {
        title: "La conexión",
        body: "Si tu navegador lo permite, la conexión con Ciclo también usa un intercambio de claves postcuántico.",
      },
    },
    note: "Ningún sistema es perfecto: quien tenga tus 12 palabras o tu contraseña puede abrir tu diario. Todo el código es abierto, así que cualquiera puede comprobarlo.",
    link: "Cómo funciona, en detalle",
  },
  how: {
    eyebrow: "Cómo funciona",
    title: "Simple de usar, honesto por dentro.",
    steps: [
      {
        title: "Marca tu periodo",
        body: "Registra tus días de sangrado y, si quieres, síntomas y notas privadas.",
      },
      {
        title: "El pronóstico se calcula aquí",
        body: "Ciclo estima tu próximo periodo y tus fases en tu dispositivo, siempre con su incertidumbre.",
      },
      {
        title: "Aprende sobre tu ciclo",
        body: "Artículos claros y con fuentes sobre biología, síntomas y cuándo consultar.",
      },
      {
        title: "Compártelo",
        body: "Es gratis y abierto. Compártelo con quien pueda necesitarlo.",
      },
    ],
  },
  science: {
    eyebrow: "El modelo",
    title: "Un pronóstico honesto.",
    body: "OpenCiclo usa un modelo estadístico de contracción (shrinkage) que mezcla tu historial con una duración típica de grandes estudios publicados. Siempre muestra un rango de incertidumbre en lugar de una fecha falsamente exacta. Sin aprendizaje profundo ni cajas negras: el modelo es abierto y está documentado.",
    docsLink: "Leer la documentación",
    modelLink: "Ver el modelo en GitHub",
  },
  learn: {
    eyebrow: "Aprender",
    title: "Información clara, para leer y compartir.",
    subtitle:
      "Educación general sobre el ciclo, los síntomas y cuándo buscar ayuda, con sus fuentes. Pública y sin necesidad de cuenta.",
    cta: "Ver todos los artículos",
  },
  resources: {
    eyebrow: "Recursos",
    title: "Todo el proyecto, abierto.",
    items: [
      {
        icon: "file-text",
        title: "Documentación",
        body: "Cómo se aloja, cómo se cifra el diario y qué significan las etiquetas del calendario.",
        href: "/help",
      },
      {
        icon: "book-open",
        title: "Aprender",
        body: "Wiki de salud sobre el ciclo, síntomas y cuidado. Bilingüe y pública.",
        href: "/learn",
      },
      {
        icon: "github",
        title: "GitHub",
        body: "Código, modelo de pronóstico y documentación de ingeniería. Licencias AGPL-3.0 y Apache 2.0.",
        href: MARKETING_LINKS.github,
        external: true,
      },
      {
        icon: "message-circle",
        title: "Contacto",
        body: "Dudas, ideas o fallos: hablamos en abierto a través de GitHub.",
        href: "/contact",
      },
    ],
  },
  finalCta: {
    title: "Empieza en tu navegador.",
    body: "Tus fechas se cifran antes de salir del dispositivo. Sin cuenta obligatoria, sin coste.",
    button: "Abrir la app",
  },
  footer: {
    disclaimer:
      "OpenCiclo ofrece pronósticos de ciclo. Los pronósticos pueden fallar. No es un dispositivo médico, un diagnóstico ni un método anticonceptivo.",
    license: "OpenCiclo / Ciclo · Apps con licencia AGPL-3.0, librería con Apache 2.0. El nombre y el logo no entran en ellas.",
    links: [
      { label: "Aprender", href: "/learn" },
      { label: "Documentación", href: "/help" },
      { label: "Privacidad", href: "/privacy" },
      { label: "GitHub", href: MARKETING_LINKS.github, external: true },
      { label: "Contacto", href: "/contact" },
    ],
  },
  contact: {
    eyebrow: "Contacto",
    title: "¿Tienes una duda o una idea?",
    body: "Por ahora gestionamos todo a través de GitHub. Abre una incidencia y te respondemos allí. Es público, así que otras personas también pueden aportar.",
    cards: [
      {
        icon: "message-circle",
        title: "Abrir una incidencia",
        body: "Reporta un fallo o propón una mejora. Es la vía más rápida para llegar al equipo.",
        action: "Ir a GitHub Issues",
        href: MARKETING_LINKS.issues,
      },
      {
        icon: "github",
        title: "Ver el código",
        body: "Explora el proyecto, la documentación de ingeniería y el modelo de pronóstico.",
        action: "Abrir el repositorio",
        href: MARKETING_LINKS.github,
      },
    ],
    privacyNote:
      "Por tu privacidad, no incluyas fechas de tu ciclo, notas del diario ni datos personales de salud en las incidencias públicas.",
    otherTitle: "Mientras tanto",
    otherLinks: [
      { label: "Leer la documentación", href: "/help" },
      { label: "Política de privacidad", href: "/privacy" },
      { label: "Aprender sobre el ciclo", href: "/learn" },
    ],
  },
  demo: {
    ariaLabel: "Demo interactiva de la app",
    sampleNote: "Día tranquilo. Menos cólicos que el mes pasado.",
    edit: "Editar",
    learnIntro: "Guías breves con fuentes citadas. Educación, no diagnóstico.",
    read: "Leer",
    settingsNote: "Tu diario se cifra en tu dispositivo. Exporta o importa tus datos cuando quieras.",
  },
};

export const enMarketing: MarketingCopy = {
  brand: "OpenCiclo",
  nav: [
    { label: "How it works", href: "#como-funciona" },
    { label: "Privacy", href: "#privacidad" },
    { label: "Learn", href: "/learn" },
    { label: "Docs", href: "/help" },
    { label: "GitHub", href: MARKETING_LINKS.github, external: true },
    { label: "Contact", href: "/contact" },
  ],
  openApp: "Open the app",
  menu: { open: "Open menu", close: "Close menu" },
  hero: {
    eyebrow: "Open source · Private by design",
    title: "Your cycle, on your device.",
    titlePrefix: "Your cycle,",
    titleLines: ["on your device.", "private.", "under your control.", "yours."],
    subtitle:
      "OpenCiclo tracks and forecasts your menstrual cycle while encrypting your diary right in your browser. No ads, no tracking, no selling your data.",
    subtitleShort: "Track and forecast your cycle with your diary encrypted in your browser. No ads, no tracking.",
    disclaimer: "Not a medical device or a contraceptive method.",
    ctaPrimary: "Open the app",
    ctaSecondary: "View on GitHub",
  },
  preview: {
    cycleDay: "Cycle day 14",
    phase: "Estimated ovulation",
    nextPeriod: "Next period in ~14 days",
    uncertainty: "±2 days · low uncertainty",
    legend: [
      { key: "menstrual", label: "Menstrual" },
      { key: "follicular", label: "Follicular" },
      { key: "ovulation", label: "Ovulation" },
      { key: "luteal", label: "Luteal" },
    ],
    caption: "An estimate with its range — never a falsely exact date.",
  },
  why: {
    eyebrow: "Why it exists",
    title: "Real privacy, not a slogan.",
    subtitle:
      "Most cycle apps live off your data. OpenCiclo does the opposite: health data never leaves your device in readable form.",
    features: [
      {
        icon: "lock",
        title: "Encrypted diary",
        body: "Your dates and notes are encrypted in your browser with AES-256. Not even we can read them on the server.",
      },
      {
        icon: "eye-off",
        title: "No tracking",
        body: "No analytics, ad pixels, or third-party SDKs that could ever receive health data.",
      },
      {
        icon: "key-round",
        title: "Super private mode",
        body: "Sign in with email and password, or with no email at all using a 12-word phrase. Your choice.",
      },
      {
        icon: "github",
        title: "Open source",
        body: "All the code can be audited: the apps under AGPL-3.0, the forecast library under Apache 2.0.",
      },
      {
        icon: "cpu",
        title: "Runs on your device",
        body: "The forecast runs in your browser. Your history never travels to a server to be predicted.",
      },
      {
        icon: "download",
        title: "Export anytime",
        body: "Download your diary as JSON or CSV, or delete it entirely whenever you decide.",
      },
    ],
  },
  quantum: {
    eyebrow: "Post-quantum encryption",
    title: "Ready for quantum computers.",
    body:
      "A large enough quantum computer could break part of the encryption the Internet uses today, and whatever someone copies now could be opened then. Ciclo already uses the algorithms that NIST, the US standards institute, has published to resist it.",
    parts: {
      diary: {
        title: "Your diary",
        body: "Encrypted on your device with AES-256 before it is saved. No known attack breaks it, not even with a quantum computer.",
      },
      signIn: {
        title: "Signing in",
        body: "Your device signs with two keys, a classical one and a post-quantum one. Both come from the key you already have: there is nothing new to keep.",
      },
      friends: {
        title: "Friends",
        body: "Every new invite combines two key exchanges. What you share stays protected as long as either one holds.",
      },
      connection: {
        title: "The connection",
        body: "If your browser supports it, the connection to Ciclo uses a post-quantum key exchange too.",
      },
    },
    note: "No system is perfect: anyone with your 12 words or your password can open your diary. All the code is open, so anyone can check it.",
    link: "How it works, in detail",
  },
  how: {
    eyebrow: "How it works",
    title: "Simple to use, honest underneath.",
    steps: [
      {
        title: "Log your period",
        body: "Record your bleeding days and, if you like, symptoms and private notes.",
      },
      {
        title: "Forecasts run on-device",
        body: "Ciclo estimates your next period and phases on your device, always with its uncertainty.",
      },
      {
        title: "Learn about your cycle",
        body: "Clear, sourced articles about biology, symptoms, and when to seek care.",
      },
      {
        title: "Share it",
        body: "It's free and open. Share it with anyone who might need it.",
      },
    ],
  },
  science: {
    eyebrow: "The model",
    title: "An honest forecast.",
    body: "OpenCiclo uses a shrinkage statistical model that blends your own history with a typical length from large published studies. It always shows an uncertainty range instead of a falsely exact date. No deep learning, no black boxes: the model is open and documented.",
    docsLink: "Read the documentation",
    modelLink: "See the model on GitHub",
  },
  learn: {
    eyebrow: "Learn",
    title: "Clear information, made to read and share.",
    subtitle:
      "General education about the cycle, symptoms, and when to seek help, with its sources. Public and no account required.",
    cta: "See all articles",
  },
  resources: {
    eyebrow: "Resources",
    title: "The whole project, in the open.",
    items: [
      {
        icon: "file-text",
        title: "Documentation",
        body: "How it's hosted, how the diary is encrypted, and what the calendar labels mean.",
        href: "/help",
      },
      {
        icon: "book-open",
        title: "Learn",
        body: "A health wiki about the cycle, symptoms, and care. Bilingual and public.",
        href: "/learn",
      },
      {
        icon: "github",
        title: "GitHub",
        body: "Code, forecast model, and engineering docs. AGPL-3.0 and Apache 2.0 licensed.",
        href: MARKETING_LINKS.github,
        external: true,
      },
      {
        icon: "message-circle",
        title: "Contact",
        body: "Questions, ideas, or bugs: we talk in the open through GitHub.",
        href: "/contact",
      },
    ],
  },
  finalCta: {
    title: "Start in your browser.",
    body: "Your dates are encrypted before they leave your device. No mandatory account, no cost.",
    button: "Open the app",
  },
  footer: {
    disclaimer:
      "OpenCiclo provides cycle forecasts. Forecasts can be wrong. It is not a medical device, a diagnosis, or a contraceptive method.",
    license: "OpenCiclo / Ciclo · Apps under AGPL-3.0, library under Apache 2.0. The name and the logo are not part of either license.",
    links: [
      { label: "Learn", href: "/learn" },
      { label: "Documentation", href: "/help" },
      { label: "Privacy", href: "/privacy" },
      { label: "GitHub", href: MARKETING_LINKS.github, external: true },
      { label: "Contact", href: "/contact" },
    ],
  },
  contact: {
    eyebrow: "Contact",
    title: "Have a question or an idea?",
    body: "For now we handle everything through GitHub. Open an issue and we'll reply there. It's public, so others can chip in too.",
    cards: [
      {
        icon: "message-circle",
        title: "Open an issue",
        body: "Report a bug or suggest an improvement. It's the fastest way to reach the team.",
        action: "Go to GitHub Issues",
        href: MARKETING_LINKS.issues,
      },
      {
        icon: "github",
        title: "Browse the code",
        body: "Explore the project, the engineering docs, and the forecast model.",
        action: "Open the repository",
        href: MARKETING_LINKS.github,
      },
    ],
    privacyNote:
      "For your privacy, don't include your cycle dates, diary notes, or personal health data in public issues.",
    otherTitle: "In the meantime",
    otherLinks: [
      { label: "Read the documentation", href: "/help" },
      { label: "Privacy policy", href: "/privacy" },
      { label: "Learn about the cycle", href: "/learn" },
    ],
  },
  demo: {
    ariaLabel: "Interactive app demo",
    sampleNote: "Calm day. Fewer cramps than last month.",
    edit: "Edit",
    learnIntro: "Short, source-cited guides. Education, not diagnosis.",
    read: "Read",
    settingsNote: "Your diary is encrypted on your device. Export or import your data whenever you want.",
  },
};
