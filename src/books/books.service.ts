import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OpenLibraryService } from '../openlibrary/openlibrary.service';
import { CreateBookDto } from './dto/create-book.dto';
import { QueryBookDto } from './dto/query-book.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class BooksService {
  private readonly logger = new Logger(BooksService.name);

  constructor(
    private prisma: PrismaService,
    private ol: OpenLibraryService,
  ) {}

  async findAll(query: QueryBookDto) {
    const page  = query.page  ?? 1;
    const limit = query.limit ?? 10;
    const skip  = (page - 1) * limit;

    const where: Prisma.BookWhereInput = {};

    if (query.search) {
      where.OR = [
        { title:  { contains: query.search, mode: 'insensitive' } },
        { author: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    if (query.category) {
      where.category = { equals: query.category, mode: 'insensitive' };
    }

    const [data, total] = await Promise.all([
      this.prisma.book.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' } }),
      this.prisma.book.count({ where }),
    ]);

    // ── Auto-import from Open Library when local search returns nothing ──────
    if (total === 0 && query.search) {
      const imported = await this.importFromOpenLibrary(query.search);
      if (imported.length > 0) {
        this.logger.log(`Imported ${imported.length} book(s) from Open Library for query "${query.search}"`);
        return {
          data: imported,
          meta: { total: imported.length, page: 1, limit, totalPages: 1 },
        };
      }
    }

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  /** Fetch from Open Library, persist new books and return them */
  private async importFromOpenLibrary(query: string) {
    const results = await this.ol.search(query, 10);
    if (results.length === 0) return [];

    const saved: Awaited<ReturnType<typeof this.prisma.book.findMany>> = [];

    for (const book of results) {
      // Avoid duplicates — skip if same title+author already exists
      const exists = await this.prisma.book.findFirst({
        where: {
          title:  { equals: book.title,  mode: 'insensitive' },
          author: { equals: book.author, mode: 'insensitive' },
        },
      });
      if (exists) { saved.push(exists); continue; }

      const created = await this.prisma.book.create({ data: book });
      saved.push(created);
    }

    return saved;
  }

  async findOne(id: string) {
    const book = await this.prisma.book.findUnique({ where: { id } });
    if (!book) throw new NotFoundException('Livro não encontrado');
    return book;
  }

  async create(dto: CreateBookDto) {
    return this.prisma.book.create({ data: dto });
  }

  // ── Cover backfill (called by the backfill script) ───────────────────────
  async backfillCovers(): Promise<{ updated: number; skipped: number }> {
    const books = await this.prisma.book.findMany({ where: { coverUrl: null } });
    let updated = 0;
    let skipped = 0;

    for (const book of books) {
      const coverUrl = await this.ol.findCover(book.title, book.author);
      if (coverUrl) {
        await this.prisma.book.update({ where: { id: book.id }, data: { coverUrl } });
        this.logger.log(`Cover found for "${book.title}"`);
        updated++;
      } else {
        skipped++;
      }
      // Respect Open Library rate limit
      await new Promise((r) => setTimeout(r, 300));
    }

    return { updated, skipped };
  }
}
