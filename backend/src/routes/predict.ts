import express from "express";

const predictRouter = express.Router();

/**
 * @swagger
 * /api/predict:
 *   post:
 *     summary: Previsão de No-Show
 *     tags: [AI]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               date:
 *                 type: string
 *               serviceId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Previsão calculada
 */
predictRouter.post("/", (req, res) => {
  // 1. Extração de Dados: Recebe a data, serviço e histórico do cliente (opcional)
  const { date, serviceId, customerHistory } = req.body;

  // 2. Validação: Garante que os dados mínimos para o cálculo existem
  if (!date || !serviceId) {
    return res.status(400).json({ message: "Missing fields" });
  }

  // --- INÍCIO DO ALGORITMO MOCK (SIMULAÇÃO DE IA) ---

  // Extrai a hora do agendamento para análise temporal
  const hour = new Date(date).getHours();

  // Probabilidade Base: Começa com 10% de chance de falta
  let prob = 0.1;

  // Regra Heurística 1: Horários fora do comercial (antes das 9h ou após 18h)
  // aumentam o risco de falta em +20%
  if (hour < 9 || hour > 18) prob += 0.2;

  // Regra Heurística 2: Histórico do Cliente
  // Se o cliente já faltou antes, adiciona 10% por falta passada.
  // O Math.min garante que esse acréscimo não ultrapasse 50% (teto de penalidade)
  if (customerHistory?.missed) {
    prob += Math.min(0.5, 0.1 * customerHistory.missed);
  }

  // --- FIM DO ALGORITMO ---

  // Formata o retorno para ter apenas 2 casas decimais (ex: 0.35)
  res.json({ noShowProbability: Number(prob.toFixed(2)) });
});

export default predictRouter;
