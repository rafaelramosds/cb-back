import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { BooksService } from './books.service';
import { CreateBookDto } from './dto/create-book.dto';
import { QueryBookDto } from './dto/query-book.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('books')
export class BooksController {
  constructor(private books: BooksService) {}

  @Get()
  findAll(@Query() query: QueryBookDto) {
    return this.books.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.books.findOne(id);
  }

  // Protected: only authenticated users can create books
  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Body() dto: CreateBookDto) {
    return this.books.create(dto);
  }
}
