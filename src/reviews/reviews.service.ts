import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';

@Injectable()
export class ReviewsService {
  constructor(private prisma: PrismaService) {}

  async findByBook(bookId: string) {
    return this.prisma.review.findMany({
      where: { bookId },
      include: { user: { select: { id: true, username: true, avatarUrl: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(bookId: string, userId: string, dto: CreateReviewDto) {
    const exists = await this.prisma.review.findUnique({
      where: { userId_bookId: { userId, bookId } },
    });
    if (exists) throw new ConflictException('Você já avaliou este livro');

    return this.prisma.review.create({
      data: { ...dto, bookId, userId },
      include: { user: { select: { id: true, username: true, avatarUrl: true } } },
    });
  }

  async update(id: string, userId: string, dto: UpdateReviewDto) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) throw new NotFoundException('Avaliação não encontrada');
    if (review.userId !== userId) throw new ForbiddenException('Sem permissão');

    return this.prisma.review.update({
      where: { id },
      data: dto,
      include: { user: { select: { id: true, username: true, avatarUrl: true } } },
    });
  }

  async remove(id: string, userId: string) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) throw new NotFoundException('Avaliação não encontrada');
    if (review.userId !== userId) throw new ForbiddenException('Sem permissão');

    await this.prisma.review.delete({ where: { id } });
    return { message: 'Avaliação removida com sucesso.' };
  }
}
