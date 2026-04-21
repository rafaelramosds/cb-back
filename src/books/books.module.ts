import { Module } from '@nestjs/common';
import { BooksService } from './books.service';
import { BooksController } from './books.controller';
import { OpenLibraryModule } from '../openlibrary/openlibrary.module';

@Module({
  imports: [OpenLibraryModule],
  providers: [BooksService],
  controllers: [BooksController],
  exports: [BooksService],
})
export class BooksModule {}
