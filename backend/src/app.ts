import express from "express";
import cors from "cors"; // Middleware de segurança para permitir acesso externo (frontend)
import morgan from "morgan"; // Middleware de log para monitorar requisições HTTP no console
import authRoutes from "./routes/auth";
import servicesRoutes  from "./routes/services";
import appointmentsRoutes from "./routes/appointments";
import myAppointmentsRoutes from "./routes/myAppointments"; 
import chatRoutes from "./routes/chat";
import predictRoutes from "./routes/predict";
import setupSwagger from "./swagger";

// Inicializa a instância da aplicação Express
const app = express();

// --- Middlewares Globais ---
// Esses middlewares são executados em TODAS as requisições que chegam na API

// Habilita CORS (Cross-Origin Resource Sharing)
// Permite que seu frontend (ex: rodando na porta 3000) consiga fazer chamadas para este backend
app.use(cors());

// Habilita o parsing de JSON
// Transforma o corpo da requisição (raw json) em um objeto JavaScript acessível via req.body
app.use(express.json());

// Logger HTTP
// Mostra no terminal o método, status e tempo de resposta de cada requisição (ex: "GET /api/health 200 2.5ms")
app.use(morgan("dev"));

// --- Definição das Rotas (Mounting) ---
// Aqui definimos os prefixos das URLs. O Express combina o prefixo com as rotas definidas nos arquivos importados.

app.use("/api/auth", authRoutes); // Ex: POST /api/auth/login
app.use("/api/services", servicesRoutes); // Ex: GET /api/services
app.use("/api/appointments", appointmentsRoutes); // Rotas de agendamento (visão da empresa)
app.use("/api/my-appointments", myAppointmentsRoutes); // Rotas de agendamento (visão do cliente logado)
app.use("/api/chat", chatRoutes); // Rotas do chatbot
app.use("/api/predict", predictRoutes); // Rotas de IA/Previsão

// --- Documentação ---
// Inicializa a interface do Swagger (geralmente em /api-docs)
setupSwagger(app);

// --- Health Check ---
// Rota simples usada por balanceadores de carga ou serviços de monitoramento (AWS, Docker)
// para verificar se a API está online e respondendo.
app.get("/health", (req, res) => res.json({ status: "ok" }));

// Exporta a instância do app configurada. 
// Geralmente é importada em um arquivo 'server.ts' ou 'index.ts' que chama o app.listen()
export default app;