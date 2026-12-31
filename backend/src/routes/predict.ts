/**
 * ROTA DE PREVISÃO DE NO-SHOW (FALTAS)
 * 
 * Este arquivo implementa um sistema de previsão de probabilidade de falta (no-show)
 * em agendamentos usando algoritmo baseado em regras heurísticas.
 * 
 * FUNCIONALIDADES:
 * - POST /api/predict - Calcula a probabilidade de um cliente faltar ao agendamento
 * 
 * ALGORITMO DE PREVISÃO (MOCK/SIMULAÇÃO):
 * 1. Probabilidade Base: 10% de chance de falta
 * 2. Fator Temporal: +20% se horário for antes das 9h ou depois das 18h
 * 3. Fator Histórico: +10% por cada falta anterior do cliente (máximo +50%)
 * 
 * ENTRADA ESPERADA:
 * - date: Data e hora do agendamento
 * - serviceId: ID do serviço agendado
 * - customerHistory (opcional): Objeto com histórico de faltas do cliente
 * 
 * SAÍDA:
 * - noShowProbability: Valor entre 0 e 1 (0% a 100%) representando risco de falta
 * 
 * OBSERVAÇÕES:
 * - Implementação simplificada para demonstração
 * - Em produção, poderia usar Machine Learning (Random Forest, Neural Networks)
 * - Útil para empresas otimizarem agenda e reduzirem prejuízos com faltas
 */

import express from "express";
import { authMiddleware } from "../middlewares/authMiddleware";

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
// Só o negócio logado usa a previsão (painel de Análises)
predictRouter.post("/", authMiddleware, (req, res) => {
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
