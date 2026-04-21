import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { MailService } from '../mail/mail.service';

const SALT_ROUNDS = 12;

function sha256(data: string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private mail: MailService,
    private config: ConfigService,
  ) {}

  private sign(user: { id: string; email: string; username: string }) {
    return this.jwt.sign({ sub: user.id, email: user.email, username: user.username });
  }

  async register(dto: RegisterDto) {
    const exists = await this.prisma.user.findFirst({
      where: { OR: [{ email: dto.email }, { username: dto.username }] },
    });
    if (exists) throw new ConflictException('E-mail ou nome de usuário já em uso');

    const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    const user = await this.prisma.user.create({
      data: { username: dto.username, email: dto.email, passwordHash },
    });

    return { access_token: this.sign(user), user: { id: user.id, username: user.username, email: user.email } };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) throw new UnauthorizedException('Credenciais inválidas');

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Credenciais inválidas');

    return { access_token: this.sign(user), user: { id: user.id, username: user.username, email: user.email } };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    // Always return 200 — do not leak whether the email exists
    if (!user) return { message: 'Se o e-mail existir, você receberá as instruções em breve.' };

    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = sha256(token);
    const expires = new Date(Date.now() + 60 * 60 * 1000); // +1h

    await this.prisma.user.update({
      where: { id: user.id },
      data: { resetToken: tokenHash, resetTokenExpires: expires },
    });

    const frontendUrl = this.config.get<string>('FRONTEND_URL', 'http://localhost:3000');
    const resetLink = `${frontendUrl}/auth/reset-password?token=${token}`;

    await this.mail.sendPasswordReset(user.email, resetLink);

    return { message: 'Se o e-mail existir, você receberá as instruções em breve.' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const tokenHash = sha256(dto.token);
    const user = await this.prisma.user.findFirst({
      where: { resetToken: tokenHash, resetTokenExpires: { gt: new Date() } },
    });
    if (!user) throw new BadRequestException('Token inválido ou expirado');

    const passwordHash = await bcrypt.hash(dto.newPassword, SALT_ROUNDS);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, resetToken: null, resetTokenExpires: null },
    });

    return { message: 'Senha redefinida com sucesso.' };
  }
}
