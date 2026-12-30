// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { eq } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";

import { isLearnCategory } from "@/lib/learn/articles";
import { LEARN_ARTICLES } from "@/lib/learn/content";
import { LEARN_CACHE_TAG } from "@/lib/learn/load";
import {
  dbRowToCatalogEntry,
  emptyLearnArticle,
  emptyLearnCopy,
  isBlankLearnCopy,
  isLearnSlug,
  isPublishReady,
  isReviewedAt,
  isSafeLearnHref,
  parseLearnArticleCopy,
  parseLearnSources,
  type CatalogDbEntry,
  type LearnEditorPayload,
} from "@/lib/learn/catalog";
import { learnArticles } from "@/lib/db/schema";
import { getDb } from "@/lib/db";

export type { LearnEditorPayload };

// The landing, every page under /learn and the sitemap are cached and carry
// the Learn catalog's tag (lib/learn/load.ts). "max" marks them stale, not
// gone: each keeps being served until a visit regenerates it, and if that
// regeneration cannot read the database, the last good version stays.
function revalidateLearn(): void {
  revalidateTag(LEARN_CACHE_TAG, "max");
  revalidatePath("/console/learn");
}

export async function loadLearnEditorPayload(slug: string): Promise<LearnEditorPayload | null> {
  if (slug === "new") {
    const article = emptyLearnArticle("");
    return {
      slug: "",
      isNew: true,
      origin: "new",
      hasShipped: false,
      status: "draft",
      article,
    };
  }
  if (!isLearnSlug(slug)) return null;

  // A failed read must fail the page. Taken for "no row", it would open the
  // shipped article, and saving that would replace the edited one.
  const rows = await getDb().select().from(learnArticles).where(eq(learnArticles.slug, slug)).limit(1);
  const entry: CatalogDbEntry | null = rows[0] ? dbRowToCatalogEntry(rows[0]) : null;
  const shipped = LEARN_ARTICLES.find((article) => article.slug === slug);

  if (entry) {
    return {
      slug,
      isNew: false,
      origin: "database",
      hasShipped: Boolean(shipped),
      status: entry.status,
      article: {
        slug: entry.slug,
        category: entry.category,
        reviewedAt: entry.reviewedAt,
        sources: entry.sources,
        es: entry.es ?? null,
        en: entry.en,
      },
    };
  }

  if (shipped) {
    return {
      slug,
      isNew: false,
      origin: "shipped",
      hasShipped: true,
      status: "published",
      article: {
        slug: shipped.slug,
        category: shipped.category,
        reviewedAt: shipped.reviewedAt,
        sources: shipped.sources,
        es: shipped.es ?? null,
        en: shipped.en,
      },
    };
  }

  return null;
}

export type UpsertLearnInput = {
  slug: string;
  category: string;
  reviewedAt: string;
  status: string;
  sources: unknown;
  es: unknown;
  en: unknown;
};

export function parseUpsertLearnInput(body: UpsertLearnInput): { ok: true; entry: CatalogDbEntry } | { ok: false; error: string } {
  if (!isLearnSlug(body.slug) || body.slug === "new") return { ok: false, error: "Invalid slug" };
  if (!isLearnCategory(body.category)) return { ok: false, error: "Invalid category" };
  if (!isReviewedAt(body.reviewedAt)) return { ok: false, error: "Invalid reviewed date" };
  if (body.status !== "draft" && body.status !== "published") return { ok: false, error: "Invalid status" };
  const sources = parseLearnSources(body.sources);
  const es = parseLearnArticleCopy(body.es);
  const en = parseLearnArticleCopy(body.en);
  if (!sources || !es || !en) return { ok: false, error: "Invalid article payload" };
  for (const source of sources) {
    if (source.href.trim() && !isSafeLearnHref(source.href.trim())) {
      return { ok: false, error: "Source URLs must be http(s)" };
    }
  }
  const entry: CatalogDbEntry = {
    slug: body.slug,
    category: body.category,
    reviewedAt: body.reviewedAt,
    status: body.status,
    sources: sources.map((source) => ({ label: source.label.trim(), href: source.href.trim() })),
    es: isBlankLearnCopy(es) ? undefined : es,
    en,
  };
  if (entry.status === "published" && !isPublishReady(entry)) {
    return { ok: false, error: "Article is not ready to publish" };
  }
  return { ok: true, entry };
}

export async function upsertLearnArticle(entry: CatalogDbEntry): Promise<void> {
  const db = getDb();
  const existing = await db.select({ id: learnArticles.id }).from(learnArticles).where(eq(learnArticles.slug, entry.slug)).limit(1);
  const values = {
    slug: entry.slug,
    category: entry.category,
    reviewedAt: entry.reviewedAt,
    status: entry.status,
    sources: entry.sources,
    copyEs: entry.es ?? emptyLearnCopy(),
    copyEn: entry.en,
    updatedAt: new Date(),
  };
  if (existing[0]) {
    await db.update(learnArticles).set(values).where(eq(learnArticles.id, existing[0].id));
  } else {
    await db.insert(learnArticles).values(values);
  }
  revalidateLearn();
}

export async function deleteLearnArticle(slug: string): Promise<boolean> {
  if (!isLearnSlug(slug)) return false;
  const db = getDb();
  const deleted = await db.delete(learnArticles).where(eq(learnArticles.slug, slug)).returning({ id: learnArticles.id });
  if (!deleted[0]) return false;
  revalidateLearn();
  return true;
}
