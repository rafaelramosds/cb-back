/**
 * Backfill cover URLs for existing books that have no cover.
 * Run: npx tsx --env-file=.env prisma/backfill-covers.ts
 */

import { PrismaClient } from '@prisma/client';
import { OpenLibraryService } from '../src/openlibrary/openlibrary.service';

const prisma = new PrismaClient();
const ol     = new OpenLibraryService();

async function main() {
  const books = await prisma.book.findMany({ where: { coverUrl: null } });
  console.log(`Found ${books.length} books without a cover.`);

  let updated = 0;
  let skipped = 0;

  for (const book of books) {
    const coverUrl = await ol.findCover(book.title, book.author);
    if (coverUrl) {
      await prisma.book.update({ where: { id: book.id }, data: { coverUrl } });
      console.log(`  ✓  ${book.title} — ${coverUrl}`);
      updated++;
    } else {
      console.log(`  –  ${book.title} — not found`);
      skipped++;
    }
    // Respect Open Library rate limit (~1 req/s)
    await new Promise((r) => setTimeout(r, 350));
  }

  console.log(`\nDone. Updated: ${updated}, Skipped: ${skipped}`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
