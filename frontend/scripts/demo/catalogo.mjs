// Catálogo curado de livros reais para os dados de demonstração.
// Só título, autor e gênero: ISBN, capa e número de páginas são buscados
// no Google Books (com Open Library como reserva) quando o script roda.
// Os gêneros seguem src/constants/genres.js.

export const CATALOGO = [
  // Romance
  { title: 'Orgulho e Preconceito', author: 'Jane Austen', genre: 'Romance' },
  { title: 'Persuasão', author: 'Jane Austen', genre: 'Romance' },
  { title: 'É Assim que Acaba', author: 'Colleen Hoover', genre: 'Romance' },
  { title: 'Como Eu Era Antes de Você', author: 'Jojo Moyes', genre: 'Romance' },
  { title: 'Teto para Dois', author: "Beth O'Leary", genre: 'Romance' },
  { title: 'Vermelho, Branco e Sangue Azul', author: 'Casey McQuiston', genre: 'Romance' },
  { title: 'Os Sete Maridos de Evelyn Hugo', author: 'Taylor Jenkins Reid', genre: 'Romance' },
  { title: 'Daisy Jones and The Six', author: 'Taylor Jenkins Reid', genre: 'Romance' },

  // Fantasia
  { title: 'O Hobbit', author: 'J. R. R. Tolkien', genre: 'Fantasia' },
  { title: 'A Sociedade do Anel', author: 'J. R. R. Tolkien', genre: 'Fantasia' },
  { title: 'Harry Potter e a Pedra Filosofal', author: 'J. K. Rowling', genre: 'Fantasia' },
  { title: 'O Nome do Vento', author: 'Patrick Rothfuss', genre: 'Fantasia' },
  { title: 'A Guerra dos Tronos', author: 'George R. R. Martin', genre: 'Fantasia' },
  { title: 'Mistborn: O Império Final', author: 'Brandon Sanderson', genre: 'Fantasia' },
  { title: 'As Crônicas de Nárnia', author: 'C. S. Lewis', genre: 'Fantasia' },
  { title: 'Corte de Espinhos e Rosas', author: 'Sarah J. Maas', genre: 'Fantasia' },

  // Ficção Científica
  { title: 'Duna', author: 'Frank Herbert', genre: 'Ficção Científica' },
  { title: 'Fundação', author: 'Isaac Asimov', genre: 'Ficção Científica' },
  { title: 'Eu, Robô', author: 'Isaac Asimov', genre: 'Ficção Científica' },
  { title: '1984', author: 'George Orwell', genre: 'Ficção Científica' },
  { title: 'Admirável Mundo Novo', author: 'Aldous Huxley', genre: 'Ficção Científica' },
  { title: 'Fahrenheit 451', author: 'Ray Bradbury', genre: 'Ficção Científica' },
  { title: 'O Guia do Mochileiro das Galáxias', author: 'Douglas Adams', genre: 'Ficção Científica' },
  { title: 'Neuromancer', author: 'William Gibson', genre: 'Ficção Científica' },
  { title: 'Perdido em Marte', author: 'Andy Weir', genre: 'Ficção Científica' },
  { title: 'Projeto Ave Maria', author: 'Andy Weir', genre: 'Ficção Científica' },

  // Suspense
  { title: 'Garota Exemplar', author: 'Gillian Flynn', genre: 'Suspense' },
  { title: 'A Paciente Silenciosa', author: 'Alex Michaelides', genre: 'Suspense' },
  { title: 'O Código Da Vinci', author: 'Dan Brown', genre: 'Suspense' },
  { title: 'Anjos e Demônios', author: 'Dan Brown', genre: 'Suspense' },
  { title: 'A Garota no Trem', author: 'Paula Hawkins', genre: 'Suspense' },
  { title: 'Verity', author: 'Colleen Hoover', genre: 'Suspense' },
  { title: 'O Silêncio dos Inocentes', author: 'Thomas Harris', genre: 'Suspense' },

  // Mistério e Detetive
  { title: 'Assassinato no Expresso do Oriente', author: 'Agatha Christie', genre: 'Mistério e Detetive' },
  { title: 'E Não Sobrou Nenhum', author: 'Agatha Christie', genre: 'Mistério e Detetive' },
  { title: 'Morte no Nilo', author: 'Agatha Christie', genre: 'Mistério e Detetive' },
  { title: 'O Cão dos Baskerville', author: 'Arthur Conan Doyle', genre: 'Mistério e Detetive' },
  { title: 'Um Estudo em Vermelho', author: 'Arthur Conan Doyle', genre: 'Mistério e Detetive' },
  { title: 'Os Homens que Não Amavam as Mulheres', author: 'Stieg Larsson', genre: 'Mistério e Detetive' },
  { title: 'O Clube do Crime das Quintas-Feiras', author: 'Richard Osman', genre: 'Mistério e Detetive' },

  // Terror
  { title: 'It: A Coisa', author: 'Stephen King', genre: 'Terror' },
  { title: 'O Iluminado', author: 'Stephen King', genre: 'Terror' },
  { title: 'Carrie, a Estranha', author: 'Stephen King', genre: 'Terror' },
  { title: 'Drácula', author: 'Bram Stoker', genre: 'Terror' },
  { title: 'Frankenstein', author: 'Mary Shelley', genre: 'Terror' },
  { title: 'O Exorcista', author: 'William Peter Blatty', genre: 'Terror' },
  { title: 'Caixa de Pássaros', author: 'Josh Malerman', genre: 'Terror' },

  // Literatura Brasileira
  { title: 'Dom Casmurro', author: 'Machado de Assis', genre: 'Literatura Brasileira' },
  { title: 'Memórias Póstumas de Brás Cubas', author: 'Machado de Assis', genre: 'Literatura Brasileira' },
  { title: 'Capitães da Areia', author: 'Jorge Amado', genre: 'Literatura Brasileira' },
  { title: 'Vidas Secas', author: 'Graciliano Ramos', genre: 'Literatura Brasileira' },
  { title: 'O Cortiço', author: 'Aluísio Azevedo', genre: 'Literatura Brasileira' },
  { title: 'A Hora da Estrela', author: 'Clarice Lispector', genre: 'Literatura Brasileira' },
  { title: 'Grande Sertão: Veredas', author: 'João Guimarães Rosa', genre: 'Literatura Brasileira' },
  { title: 'Torto Arado', author: 'Itamar Vieira Junior', genre: 'Literatura Brasileira' },
  { title: 'O Quinze', author: 'Rachel de Queiroz', genre: 'Literatura Brasileira' },
  { title: 'Iracema', author: 'José de Alencar', genre: 'Literatura Brasileira' },
  { title: 'Macunaíma', author: 'Mário de Andrade', genre: 'Literatura Brasileira' },
  { title: 'Tudo É Rio', author: 'Carla Madeira', genre: 'Literatura Brasileira' },

  // Autoajuda
  { title: 'Hábitos Atômicos', author: 'James Clear', genre: 'Autoajuda' },
  { title: 'O Poder do Hábito', author: 'Charles Duhigg', genre: 'Autoajuda' },
  { title: 'Mais Esperto que o Diabo', author: 'Napoleon Hill', genre: 'Autoajuda' },
  { title: 'A Sutil Arte de Ligar o F*da-se', author: 'Mark Manson', genre: 'Autoajuda' },
  { title: 'Como Fazer Amigos e Influenciar Pessoas', author: 'Dale Carnegie', genre: 'Autoajuda' },
  { title: 'O Poder do Agora', author: 'Eckhart Tolle', genre: 'Autoajuda' },
  { title: 'Mindset', author: 'Carol S. Dweck', genre: 'Autoajuda' },
  { title: 'Ansiedade: Como Enfrentar o Mal do Século', author: 'Augusto Cury', genre: 'Autoajuda' },

  // Clássicos
  { title: 'Cem Anos de Solidão', author: 'Gabriel García Márquez', genre: 'Clássicos' },
  { title: 'Crime e Castigo', author: 'Fiódor Dostoiévski', genre: 'Clássicos' },
  { title: 'Dom Quixote', author: 'Miguel de Cervantes', genre: 'Clássicos' },
  { title: 'O Morro dos Ventos Uivantes', author: 'Emily Brontë', genre: 'Clássicos' },
  { title: 'Os Miseráveis', author: 'Victor Hugo', genre: 'Clássicos' },
  { title: 'O Grande Gatsby', author: 'F. Scott Fitzgerald', genre: 'Clássicos' },
  { title: 'A Revolução dos Bichos', author: 'George Orwell', genre: 'Clássicos' },

  // Ficção Contemporânea
  { title: 'A Biblioteca da Meia-Noite', author: 'Matt Haig', genre: 'Ficção Contemporânea' },
  { title: 'O Caçador de Pipas', author: 'Khaled Hosseini', genre: 'Ficção Contemporânea' },
  { title: 'O Alquimista', author: 'Paulo Coelho', genre: 'Ficção Contemporânea' },
  { title: 'Ensaio sobre a Cegueira', author: 'José Saramago', genre: 'Ficção Contemporânea' },
  { title: 'Pessoas Normais', author: 'Sally Rooney', genre: 'Ficção Contemporânea' },

  // Ficção Histórica
  { title: 'A Menina que Roubava Livros', author: 'Markus Zusak', genre: 'Ficção Histórica' },
  { title: 'O Menino do Pijama Listrado', author: 'John Boyne', genre: 'Ficção Histórica' },
  { title: 'Toda Luz que Não Podemos Ver', author: 'Anthony Doerr', genre: 'Ficção Histórica' },
  { title: 'O Nome da Rosa', author: 'Umberto Eco', genre: 'Ficção Histórica' },
  { title: 'O Tatuador de Auschwitz', author: 'Heather Morris', genre: 'Ficção Histórica' },

  // Jovem Adulto
  { title: 'A Culpa É das Estrelas', author: 'John Green', genre: 'Jovem Adulto' },
  { title: 'Jogos Vorazes', author: 'Suzanne Collins', genre: 'Jovem Adulto' },
  { title: 'Extraordinário', author: 'R. J. Palacio', genre: 'Jovem Adulto' },
  { title: 'Percy Jackson e o Ladrão de Raios', author: 'Rick Riordan', genre: 'Jovem Adulto' },
  { title: 'Divergente', author: 'Veronica Roth', genre: 'Jovem Adulto' },
  { title: 'A Seleção', author: 'Kiera Cass', genre: 'Jovem Adulto' },

  // Infantil
  { title: 'O Pequeno Príncipe', author: 'Antoine de Saint-Exupéry', genre: 'Infantil' },
  { title: 'O Menino Maluquinho', author: 'Ziraldo', genre: 'Infantil' },
  { title: 'Reinações de Narizinho', author: 'Monteiro Lobato', genre: 'Infantil' },
  { title: 'Matilda', author: 'Roald Dahl', genre: 'Infantil' },
  { title: 'A Fantástica Fábrica de Chocolate', author: 'Roald Dahl', genre: 'Infantil' },
  { title: 'Coraline', author: 'Neil Gaiman', genre: 'Infantil' },

  // HQ e Mangá
  { title: 'Maus', author: 'Art Spiegelman', genre: 'HQ e Mangá' },
  { title: 'Persépolis', author: 'Marjane Satrapi', genre: 'HQ e Mangá' },
  { title: 'Watchmen', author: 'Alan Moore', genre: 'HQ e Mangá' },
  { title: 'Turma da Mônica: Laços', author: 'Vitor Cafaggi', genre: 'HQ e Mangá' },
  { title: 'One Piece Vol. 1', author: 'Eiichiro Oda', genre: 'HQ e Mangá' },
  { title: 'Death Note Vol. 1', author: 'Tsugumi Ohba', genre: 'HQ e Mangá' },

  // Biografia
  { title: 'Steve Jobs', author: 'Walter Isaacson', genre: 'Biografia' },
  { title: 'Eu Sou Malala', author: 'Malala Yousafzai', genre: 'Biografia' },
  { title: 'O Diário de Anne Frank', author: 'Anne Frank', genre: 'Biografia' },
  { title: 'Minha História', author: 'Michelle Obama', genre: 'Biografia' },

  // História
  { title: 'Sapiens: Uma Breve História da Humanidade', author: 'Yuval Noah Harari', genre: 'História' },
  { title: '1808', author: 'Laurentino Gomes', genre: 'História' },
  { title: 'Escravidão', author: 'Laurentino Gomes', genre: 'História' },
  { title: 'Armas, Germes e Aço', author: 'Jared Diamond', genre: 'História' },

  // Ciência
  { title: 'Uma Breve História do Tempo', author: 'Stephen Hawking', genre: 'Ciência' },
  { title: 'Cosmos', author: 'Carl Sagan', genre: 'Ciência' },
  { title: 'O Gene Egoísta', author: 'Richard Dawkins', genre: 'Ciência' },
  { title: 'O Universo numa Casca de Noz', author: 'Stephen Hawking', genre: 'Ciência' },

  // Filosofia
  { title: 'O Mundo de Sofia', author: 'Jostein Gaarder', genre: 'Filosofia' },
  { title: 'Meditações', author: 'Marco Aurélio', genre: 'Filosofia' },
  { title: 'O Mito de Sísifo', author: 'Albert Camus', genre: 'Filosofia' },
  { title: 'Assim Falou Zaratustra', author: 'Friedrich Nietzsche', genre: 'Filosofia' },

  // Negócios
  { title: 'Pai Rico, Pai Pobre', author: 'Robert T. Kiyosaki', genre: 'Negócios' },
  { title: 'A Psicologia Financeira', author: 'Morgan Housel', genre: 'Negócios' },
  { title: 'Rápido e Devagar', author: 'Daniel Kahneman', genre: 'Negócios' },
  { title: 'A Startup Enxuta', author: 'Eric Ries', genre: 'Negócios' },
  { title: 'O Investidor Inteligente', author: 'Benjamin Graham', genre: 'Negócios' },

  // Poesia
  { title: 'Antologia Poética', author: 'Carlos Drummond de Andrade', genre: 'Poesia' },
  { title: 'Morte e Vida Severina', author: 'João Cabral de Melo Neto', genre: 'Poesia' },
  { title: 'Mensagem', author: 'Fernando Pessoa', genre: 'Poesia' },
  { title: 'Estrela da Vida Inteira', author: 'Manuel Bandeira', genre: 'Poesia' },
  { title: 'Outros Jeitos de Usar a Boca', author: 'Rupi Kaur', genre: 'Poesia' },

  // Contos
  { title: 'Laços de Família', author: 'Clarice Lispector', genre: 'Contos' },
  { title: 'Felicidade Clandestina', author: 'Clarice Lispector', genre: 'Contos' },
  { title: 'Primeiras Estórias', author: 'João Guimarães Rosa', genre: 'Contos' },

  // Teatro
  { title: 'Auto da Compadecida', author: 'Ariano Suassuna', genre: 'Teatro' },
  { title: 'Hamlet', author: 'William Shakespeare', genre: 'Teatro' },
  { title: 'Romeu e Julieta', author: 'William Shakespeare', genre: 'Teatro' },
  { title: 'Vestido de Noiva', author: 'Nelson Rodrigues', genre: 'Teatro' },

  // Humor
  { title: 'Comédias da Vida Privada', author: 'Luis Fernando Verissimo', genre: 'Humor' },
  { title: 'O Analista de Bagé', author: 'Luis Fernando Verissimo', genre: 'Humor' },
  { title: 'Diário de um Banana', author: 'Jeff Kinney', genre: 'Humor' },

  // Religião e Espiritualidade
  { title: 'A Cabana', author: 'William P. Young', genre: 'Religião e Espiritualidade' },
  { title: 'Cartas de um Diabo a seu Aprendiz', author: 'C. S. Lewis', genre: 'Religião e Espiritualidade' },

  // Acadêmico
  { title: 'Código Limpo', author: 'Robert C. Martin', genre: 'Acadêmico' },
  { title: 'Algoritmos: Teoria e Prática', author: 'Thomas H. Cormen', genre: 'Acadêmico' },
  { title: 'Cálculo Volume 1', author: 'James Stewart', genre: 'Acadêmico' },
  { title: 'Fundamentos de Física', author: 'David Halliday', genre: 'Acadêmico' },
];
