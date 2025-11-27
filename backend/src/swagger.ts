import swaggerUi from "swagger-ui-express"; // Biblioteca que gera a interface visual (HTML/CSS) onde você testa a API
import swaggerJsdoc from "swagger-jsdoc";   // Biblioteca que lê seus comentários no código e gera o JSON da especificação
import { Express } from "express";
import path from "path";

const options = {
  definition: {
    openapi: "3.0.0", // Define que estamos usando a versão 3 do padrão OpenAPI
    info: {
      title: "Plataforma de Agendamento - API",
      version: "1.0.0",
      description: "Documentação da API do MVP SaaS de Agendamentos."
    },
    // Configuração dos Servidores:
    // Define a URL base para onde o Swagger enviará as requisições quando você clicar no botão "Try it out".
    servers: [
      {
        url: "http://localhost:4000",
        description: "Servidor Local"
      }
    ],
    // Componentes de Segurança:
    // Esta parte é crucial para testar rotas protegidas.
    // Ela configura o esquema "bearerAuth", que habilita o botão "Authorize" (cadeado verde) na interface.
    // Isso permite colar o Token JWT, que será enviado automaticamente no Header 'Authorization' das requisições.
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
  },
  // Scanner de Rotas:
  // Aqui indicamos onde estão os arquivos que contêm os comentários /** @swagger ... */
  // O path.join garante que o caminho funcione tanto em Windows quanto Linux.
  apis: [
    path.join(__dirname, "./routes/*.ts") 
  ]
};

// Gera o objeto JSON completo com todas as rotas e configurações
const specs = swaggerJsdoc(options);

export default function setupSwagger(app: Express) {
  // Middleware do Swagger:
  // Cria a rota '/api-docs' e serve a interface gráfica baseada nas especificações geradas (specs)
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(specs));
  console.log("📄 Documentação Swagger disponível em http://localhost:4000/api-docs");
}