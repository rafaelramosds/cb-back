# BookBox — Backend

API REST do BookBox, uma aplicação de resenhas de livros. Construída com NestJS, Prisma ORM e PostgreSQL.

## Tecnologias

- **Node.js 20** + **TypeScript**
- **NestJS 11** — framework para a API REST
- **Prisma 6** — ORM com migrations e type-safety
- **PostgreSQL 16** — banco de dados relacional
- **JWT + Passport** — autenticação stateless
- **bcrypt** — hash de senhas
- **Mailgun** — envio de e-mail para reset de senha
- **PM2** — gerenciador de processos em produção

## Estrutura

```
src/
├── auth/          # login, registro, JWT strategy
├── books/         # CRUD de livros + integração Open Library
├── reviews/       # resenhas por livro
├── users/         # perfil do usuário
├── mail/          # serviço de e-mail (reset de senha)
├── openlibrary/   # cliente para busca de capas
└── prisma/        # PrismaService global
prisma/
├── schema.prisma  # modelos User, Book, Review
├── migrations/    # histórico de migrations
└── seed.ts        # seed com 34 livros
```

## Rodando localmente

### Pré-requisitos

- Node.js 20+
- PostgreSQL rodando localmente
- (Opcional) Conta no Mailgun para testar reset de senha

### 1. Instalar dependências

```bash
npm install
```

### 2. Configurar variáveis de ambiente

Copie o arquivo de exemplo e preencha com os seus dados:

```bash
cp .env.example .env
```

Edite o `.env`:

```env
DATABASE_URL="postgresql://usuario:senha@localhost:5432/bookbox?schema=production"
JWT_SECRET=um_segredo_bem_longo_e_aleatorio
PORT=3001
FRONTEND_URL=http://localhost:3000

# E-mail (reset de senha) — opcional para desenvolvimento
EMAIL_PROVIDER=mailgun
EMAIL_FROM=noreply@seudominio.com
MAILGUN_API_KEY=sua_chave_mailgun
MAILGUN_DOMAIN=sandbox_ou_dominio_verificado.mailgun.org
MAILGUN_API_BASE_URL=https://api.mailgun.net
```

> Sem configurar o Mailgun, o link de reset de senha é apenas logado no terminal durante o desenvolvimento.
>
> Para testar o envio de e-mail, entre em contato para receber as credenciais do sandbox utilizado em desenvolvimento.

### 3. Criar o banco e rodar migrations

```bash
npx prisma migrate deploy
```

### 4. Popular com dados iniciais (opcional)

```bash
npm run seed
```

Isso insere 34 livros com capas buscadas da Open Library.

### 5. Iniciar em modo desenvolvimento

```bash
npm run start:dev
```

A API ficará disponível em `http://localhost:3001`.

## Endpoints principais

| Método | Rota | Descrição | Auth |
|--------|------|-----------|------|
| POST | `/api/auth/register` | Criar conta | — |
| POST | `/api/auth/login` | Login (retorna JWT) | — |
| POST | `/api/auth/forgot-password` | Solicitar reset de senha | — |
| POST | `/api/auth/reset-password` | Redefinir senha via token | — |
| GET | `/api/books` | Listar livros (paginação, busca, filtro) | — |
| GET | `/api/books/:id` | Detalhes de um livro | — |
| GET | `/api/books/:id/reviews` | Resenhas de um livro | — |
| POST | `/api/books/:id/reviews` | Criar resenha | JWT |
| PATCH | `/api/books/:id/reviews/:reviewId` | Editar resenha | JWT (dono) |
| DELETE | `/api/books/:id/reviews/:reviewId` | Deletar resenha | JWT (dono) |
| GET | `/api/users/me` | Perfil do usuário logado | JWT |
| PATCH | `/api/users/me` | Atualizar perfil (username, avatar) | JWT |
| GET | `/api/users/me/reviews` | Resenhas do usuário logado | JWT |

## Build para produção

```bash
npm run build
```

O output fica em `dist/`. Para iniciar:

```bash
npm run start:prod
# ou com PM2:
pm2 start dist/src/main.js --name bookbox-api
```

## Deploy (servidor próprio)

Ver instruções detalhadas no README raiz do repositório. Em resumo:

1. Fazer o build localmente (`npm run build`)
2. Enviar `dist/` via rsync para o servidor
3. Copiar `.env` de produção
4. Rodar `npx prisma migrate deploy` no servidor
5. Iniciar com PM2
