/**
 * ROTA DE CHATBOT COM IA
 * 
 * Este arquivo implementa um chatbot assistente virtual para a plataforma BookEasy.
 * 
 * FUNCIONALIDADES:
 * - POST /api/chat - Processa mensagens do usuário e retorna respostas inteligentes
 * 
 * MODOS DE OPERAÇÃO:
 * 1. MODO SIMULAÇÃO:
 *    - Usa regras baseadas em palavras-chave para responder perguntas comuns
 *    - Tópicos: agendamento, cancelamento, preços, horários, localização
 *    - Ativado quando OPENAI_API_KEY não está configurada
 * 
 * 2. MODO OPENAI:
 *    - Integração com GPT-4o-mini para respostas mais naturais e contextuais
 *    - Requer chave válida da API OpenAI
 *    - Fallback automático para modo simulação em caso de erro
 * 
 * OBSERVAÇÕES:
 * - Respostas simuladas têm delay de 600ms para simular processamento
 * - Sistema de fallback garante que o chat sempre funcione
 */

import express from "express";
import OpenAI from "openai";

const chatRouter = express.Router();

// Função de "Inteligência Artificial" Simulada (Baseada em Regras)
function getSmartReply(message: string): string {
  const lowerMsg = message.toLowerCase();

  if (lowerMsg.includes("oi") || lowerMsg.includes("olá") || lowerMsg.includes("bom dia") || lowerMsg.includes("boa tarde")) {
    return "Olá! Sou o assistente virtual da BookEasy. Posso tirar dúvidas sobre como agendar, horários, preços ou localização.";
  }
  
  if (lowerMsg.includes("agendar") || lowerMsg.includes("marcar") || lowerMsg.includes("reserva")) {
    return "É muito simples: vá até a página inicial, escolha o serviço desejado e clique em 'Agendar Agora'. Depois é só escolher o dia e horário!";
  }

  if (lowerMsg.includes("cancelar") || lowerMsg.includes("cancelamento") || lowerMsg.includes("desmarcar")) {
    return "Para cancelar, faça login, vá até a aba 'Meus Agendamentos' e clique no botão de cancelar ao lado do seu horário.";
  }

  if (lowerMsg.includes("preço") || lowerMsg.includes("valor") || lowerMsg.includes("custa") || lowerMsg.includes("pagamento")) {
    return "Nossos preços variam de acordo com o serviço escolhido (Corte, Barba, etc). Você pode conferir o valor exato de cada um na lista da página inicial.";
  }

  if (lowerMsg.includes("horário") || lowerMsg.includes("hora") || lowerMsg.includes("aberto") || lowerMsg.includes("fecha")) {
    return "Funcionamos de Segunda a Sábado, das 09:00 às 18:00. Aos domingos estamos fechados.";
  }

  if (lowerMsg.includes("endereço") || lowerMsg.includes("onde") || lowerMsg.includes("fica") || lowerMsg.includes("local")) {
    return "Estamos localizados na Rua das Flores, 123, Centro. Temos estacionamento no local!";
  }

  return "Desculpe, ainda estou aprendendo e não entendi sua pergunta. Tente perguntar sobre 'horários', 'onde fica' ou 'como agendar'.";
}

/**
 * @swagger
 * tags:
 *   name: AI
 *   description: Funcionalidades de Inteligência Artificial (Chatbot e Previsões)
 */

/**
 * @swagger
 * /api/chat:
 *   post:
 *     summary: Envia uma mensagem para o Chatbot
 *     description: Processa a mensagem do usuário e retorna uma resposta (via OpenAI ou Regras Simuladas).
 *     tags: [AI]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - message
 *             properties:
 *               message:
 *                 type: string
 *                 description: A mensagem do usuário
 *                 example: "Como faço para agendar um horário?"
 *     responses:
 *       200:
 *         description: Resposta do assistente retornada com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 reply:
 *                   type: string
 *                   description: Texto da resposta do bot
 *                   example: "Para agendar, basta acessar a página inicial..."
 *       400:
 *         description: Mensagem ausente no corpo da requisição
 *       500:
 *         description: Erro interno no processamento do chat
 */
chatRouter.post("/", async (req, res) => {
  const { message } = req.body;
  if (!message || typeof message !== "string") return res.status(400).json({ message: "Missing message" });
  // Limite de tamanho: a rota é pública e cada mensagem pode virar uma chamada paga à OpenAI
  if (message.length > 500) return res.status(400).json({ message: "Mensagem muito longa (máximo de 500 caracteres)" });

  const OPENAI_KEY = process.env.OPENAI_API_KEY;

  // MODO SIMULAÇÃO (GRÁTIS E RÁPIDO)
  if (!OPENAI_KEY || OPENAI_KEY === "") {
    const reply = getSmartReply(message);
    setTimeout(() => {
        return res.json({ reply });
    }, 600);
    return; 
  }

  // MODO OPENAI
  try {
    const client = new OpenAI({ apiKey: OPENAI_KEY });
    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "Você é um assistente útil de uma plataforma de agendamentos chamada BookEasy. Seja breve e cordial, sem pontos de exclamação." },
        { role: "user", content: message }
      ],
      max_tokens: 150,
    });

    const reply = completion?.choices?.[0]?.message?.content || "Desculpe, sem resposta.";
    res.json({ reply });
  } catch (err) {
    console.error("Erro OpenAI, usando fallback:", err);
    const reply = getSmartReply(message);
    res.json({ reply });
  }
});

export default chatRouter;