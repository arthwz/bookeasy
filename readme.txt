REQUISITOS DO SISTEMA:
- Node.js (versão 18 ou superior)
- PostgreSQL (versão 14 ou superior) rodando na porta 5432
- Git (opcional, para controle de versão)

INSTALAÇÃO:

1. IMPORTANTE: Inicie o PostgreSQL antes de continuar
   
   OPÇÃO A - Windows (Serviço):
   - Pressione Win + R, digite "services.msc"
   - Procure "postgresql-x64-XX" e clique em "Iniciar"
   
   OPÇÃO B - Docker:
   - Execute: docker run --name postgres-dev -e POSTGRES_PASSWORD=1234 -e POSTGRES_DB=project_db -p 5432:5432 -d postgres
   
   OPÇÃO C - Linha de comando (se instalado via brew/apt):
   - Linux: sudo service postgresql start
   - Mac: brew services start postgresql

2. Extraia o ZIP do projeto
3. Abra o terminal na pasta `backend` e execute:
   npm install

4. Configure o arquivo `.env` na pasta backend com suas credenciais do PostgreSQL
5. Gere o Prisma Client:
   npx prisma generate

6. Execute as migrations do banco de dados:
   npx prisma migrate dev

7. Inicie o backend:
   npm run dev

8. Em outro terminal, vá para a pasta `frontend` e execute:
   npm install
   npm run dev

9. Acesse http://localhost:5173 para o frontend
10. A documentação da API (Swagger) está em http://localhost:4000/api-docs

SOLUÇÃO DE PROBLEMAS:
- Erro "prisma generate": Execute `npx prisma generate` na pasta backend
- Erro "Can't reach database": Verifique se o PostgreSQL está rodando na porta 5432
  * Windows: Abra services.msc e inicie o serviço postgresql
  * Verifique com: psql -U postgres -h localhost -p 5432
  * Se a porta estiver ocupada, altere no .env para outra porta
- Erro "OpenAI quota exceeded": Deixe OPENAI_API_KEY vazio para usar modo simulação
+