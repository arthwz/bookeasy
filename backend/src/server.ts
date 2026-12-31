// 1. Carregamento de Ambiente:
// O método config() lê o arquivo .env na raiz do projeto e injeta as variáveis em process.env.
// Deve ser a primeira coisa a rodar para garantir que o banco de dados e segredos estejam disponíveis.
import 'dotenv/config'; // import, e não chamada: assim roda antes do import do app abaixo

import app from './app'; // Importa a instância do Express já configurada com rotas e middlewares

// 2. Definição de Porta:
// Em ambientes de nuvem (AWS, Heroku, Render), a porta é atribuída dinamicamente via process.env.PORT.
// O operador "||" garante que, se não houver variável de ambiente (uso local), o padrão será 4000.
const PORT = Number(process.env.PORT) || 4000;

// 3. Inicialização do Servidor:
// O método .listen() inicia o loop de eventos do Node.js, ficando aguardando requisições HTTP na porta especificada.
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});