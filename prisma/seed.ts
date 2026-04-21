/**
 * Seed — insere ~20 livros de exemplo no banco
 * Executar: npx ts-node -r tsconfig-paths/register prisma/seed.ts
 * Ou: npx ts-node prisma/seed.ts
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const books = [
  { title: '1984', author: 'George Orwell', category: 'Fiction', summary: 'Uma distopia sobre vigilância total e controle do Estado sobre a realidade.' },
  { title: 'Admirável Mundo Novo', author: 'Aldous Huxley', category: 'Fiction', summary: 'Sociedade futurista onde humanos são fabricados e condicionados para a felicidade.' },
  { title: 'O Senhor dos Anéis', author: 'J.R.R. Tolkien', category: 'Fantasy', summary: 'A epopeia de Frodo e a destruição do Um Anel no Monte Doom.' },
  { title: 'Harry Potter e a Pedra Filosofal', author: 'J.K. Rowling', category: 'Fantasy', summary: 'Um jovem bruxo descobre seus poderes e ingressa em Hogwarts.' },
  { title: 'Duna', author: 'Frank Herbert', category: 'Science Fiction', summary: 'Épico de ficção científica em um planeta desértico com especiaria preciosa.' },
  { title: 'Sapiens', author: 'Yuval Noah Harari', category: 'Non-Fiction', summary: 'A história da humanidade desde o Homo sapiens até a era moderna.' },
  { title: 'O Poder do Hábito', author: 'Charles Duhigg', category: 'Non-Fiction', summary: 'Como os hábitos funcionam e como podemos transformá-los.' },
  { title: 'Clean Code', author: 'Robert C. Martin', category: 'Technology', summary: 'Princípios e práticas para escrever código limpo e de fácil manutenção.' },
  { title: 'The Pragmatic Programmer', author: 'Andrew Hunt & David Thomas', category: 'Technology', summary: 'Guia essencial para desenvolvedores que querem evoluir na carreira.' },
  { title: 'Dom Casmurro', author: 'Machado de Assis', category: 'Fiction', summary: 'A história de Bentinho e Capitu — Capitu traiu ou não traiu?' },
  { title: 'A Revolução dos Bichos', author: 'George Orwell', category: 'Fiction', summary: 'Alegoria política sobre o totalitarismo através de animais numa fazenda.' },
  { title: 'O Pequeno Príncipe', author: 'Antoine de Saint-Exupéry', category: 'Fiction', summary: 'Um príncipe de outro planeta viaja pelo universo aprendendo sobre a vida.' },
  { title: 'Thinking, Fast and Slow', author: 'Daniel Kahneman', category: 'Non-Fiction', summary: 'Como dois sistemas de pensamento moldam nossas decisões e julgamentos.' },
  { title: 'Neuromancer', author: 'William Gibson', category: 'Science Fiction', summary: 'O romance fundador do cyberpunk — hackers, IAs e megacorporações.' },
  { title: 'A Brief History of Time', author: 'Stephen Hawking', category: 'Science', summary: 'Uma introdução acessível à cosmologia, buracos negros e o Big Bang.' },
  { title: 'O Alquimista', author: 'Paulo Coelho', category: 'Fiction', summary: 'Um pastor espanhol segue sua lenda pessoal em busca de um tesouro.' },
  { title: 'Fundação', author: 'Isaac Asimov', category: 'Science Fiction', summary: 'A psicohistória e o plano para preservar o conhecimento da humanidade.' },
  { title: 'A Arte da Guerra', author: 'Sun Tzu', category: 'Non-Fiction', summary: 'Tratado militar sobre estratégia e liderança com aplicações modernas.' },
  { title: 'Cem Anos de Solidão', author: 'Gabriel García Márquez', category: 'Fiction', summary: 'A saga da família Buendía em Macondo ao longo de cem anos.' },
  { title: 'Design Patterns', author: 'GoF', category: 'Technology', summary: 'Os 23 padrões de projeto clássicos para desenvolvimento orientado a objetos.' },
];

async function main() {
  console.log('Seeding books...');
  const created = await prisma.book.createMany({ data: books, skipDuplicates: true });
  console.log(`Seeded ${created.count} books (skipped duplicates).`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
