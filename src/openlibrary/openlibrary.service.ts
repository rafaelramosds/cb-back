import { Injectable, Logger } from '@nestjs/common';

const OL_SEARCH = 'https://openlibrary.org/search.json';
const OL_COVER  = 'https://covers.openlibrary.org/b/id';

/** Maps Open Library subject tags to our categories */
const SUBJECT_CATEGORY_MAP: Record<string, string> = {
  fiction: 'Fiction',
  novel: 'Fiction',
  romance: 'Romance',
  fantasy: 'Fantasy',
  'science fiction': 'Science Fiction',
  'science-fiction': 'Science Fiction',
  scifi: 'Science Fiction',
  technology: 'Technology',
  programming: 'Technology',
  computers: 'Technology',
  software: 'Technology',
  science: 'Science',
  history: 'History',
  biography: 'Biography',
  memoir: 'Biography',
  nonfiction: 'Non-Fiction',
  'non-fiction': 'Non-Fiction',
  'self-help': 'Non-Fiction',
  philosophy: 'Non-Fiction',
};

export interface OLBook {
  title:    string;
  author:   string;
  category: string;
  summary:  string | null;
  coverUrl: string | null;
}

@Injectable()
export class OpenLibraryService {
  private readonly logger = new Logger(OpenLibraryService.name);

  coverUrl(coverId: number): string {
    return `${OL_COVER}/${coverId}-L.jpg`;
  }

  private detectCategory(subjects: string[] = []): string {
    for (const subject of subjects) {
      const lower = subject.toLowerCase();
      for (const [key, cat] of Object.entries(SUBJECT_CATEGORY_MAP)) {
        if (lower.includes(key)) return cat;
      }
    }
    return 'Fiction';
  }

  /** Fetch description from the Works API for a given work key (e.g. /works/OL893415W) */
  private async fetchDescription(workKey: string): Promise<string | null> {
    try {
      const res = await fetch(`https://openlibrary.org${workKey}.json`, {
        signal: AbortSignal.timeout(5000),
        headers: { 'User-Agent': 'BookBox/1.0 (bookbox@controlbox.app)' },
      });
      if (!res.ok) return null;

      const data = (await res.json()) as { description?: string | { value: string } };
      const raw = data.description;
      if (!raw) return null;
      return typeof raw === 'string' ? raw : raw.value;
    } catch {
      return null;
    }
  }

  /** Search Open Library and return normalised books ready for DB insertion */
  async search(query: string, limit = 5): Promise<OLBook[]> {
    try {
      const params = new URLSearchParams({
        q: query,
        limit: String(limit),
      });

      const res = await fetch(`${OL_SEARCH}?${params}`, {
        signal: AbortSignal.timeout(8000),
        headers: { 'User-Agent': 'BookBox/1.0 (bookbox@controlbox.app)' },
      });

      if (!res.ok) {
        this.logger.warn(`Open Library responded ${res.status}`);
        return [];
      }

      const json = (await res.json()) as {
        docs: {
          title:             string;
          author_name?:      string[];
          subject?:          string[];
          cover_i?:          number;
          key?:              string;
        }[];
      };

      const docs = json.docs.filter((d) => d.title && d.author_name?.length);

      // Fetch descriptions from Works API in parallel (best-effort, 5s timeout each)
      const descriptions = await Promise.allSettled(
        docs.map((d) => (d.key ? this.fetchDescription(d.key) : Promise.resolve(null))),
      );

      return docs.map((d, i) => ({
        title:    d.title,
        author:   d.author_name![0],
        category: this.detectCategory(d.subject),
        summary:  descriptions[i].status === 'fulfilled' ? (descriptions[i].value ?? null) : null,
        coverUrl: d.cover_i ? this.coverUrl(d.cover_i) : null,
      }));
    } catch (err) {
      this.logger.error('Open Library fetch failed', err);
      return [];
    }
  }

  /** Look up a single book by title+author for cover enrichment */
  async findCover(title: string, author: string): Promise<string | null> {
    const results = await this.search(`${title} ${author}`, 3);
    return results[0]?.coverUrl ?? null;
  }
}
