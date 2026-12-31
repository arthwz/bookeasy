/**
 * ROTAS DE AGENDAMENTOS DO CLIENTE
 * 
 * Este arquivo gerencia as rotas relacionadas aos agendamentos do cliente autenticado.
 * 
 * FUNCIONALIDADES:
 * - GET /api/my-appointments - Lista todos os agendamentos do cliente logado
 *   * Retorna histórico completo ordenado por data (mais recente primeiro)
 *   * Inclui dados do serviço e da empresa de cada agendamento
 * 
 * - PUT /api/my-appointments/:id/cancel - Cancela um agendamento específico
 *   * Valida propriedade (cliente só pode cancelar seus próprios agendamentos)
 *   * Altera status para "cancelled"
 *   * Implementa segurança contra cancelamento não autorizado
 * 
 * SEGURANÇA:
 * - Todas as rotas protegidas por customerAuthMiddleware
 * - Validação de propriedade impede acesso a dados de outros usuários
 * - Token JWT obrigatório para acesso
 */

import { Router } from 'express';
import prisma from '../prismaClient';
// Importa o middleware que valida o token JWT do cliente e injeta os dados em req.customer
import { customerAuthMiddleware, CustomerRequest } from '../middlewares/customerAuthMiddleware';
import { publicBusinessSelect } from '../lib/publicFields';

const router = Router();

// Rota: GET /api/my-appointments
// Objetivo: Retornar o histórico completo de agendamentos do cliente logado
router.get('/', customerAuthMiddleware, async (req: CustomerRequest, res) => {
  try {
    // O middleware já decodificou o token, pegamos o ID do usuário autenticado aqui
    const customerId = req.customer?.id;
    if (!customerId) return res.status(401).json({ message: "Cliente não identificado" });

    // Consulta ao banco (Prisma):
    const appts = await prisma.appointment.findMany({
      where: { customerId }, // Filtro: Traz apenas agendamentos onde a coluna customerId bate com o usuário logado
      include: { service: true, business: { select: publicBusinessSelect } }, // "Join": Serviço e dados públicos da Empresa (sem senha)
      orderBy: { date: 'desc' } // Ordenação: Do mais recente para o mais antigo
    });
    
    res.json(appts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao buscar agendamentos' });
  }
});

// Rota: PUT /api/my-appointments/:id/cancel
// Objetivo: Permitir que o cliente cancele um agendamento pendente
router.put('/:id/cancel', customerAuthMiddleware, async (req: CustomerRequest, res) => {
  try {
    const { id } = req.params; // ID do agendamento vindo da URL
    const customerId = req.customer?.id; // ID do cliente vindo do Token

    // 1. Busca o agendamento para verificar se existe
    const appt = await prisma.appointment.findUnique({ where: { id } });
    
    if (!appt) return res.status(404).json({ message: "Agendamento não encontrado" });

    // 2. Verificação de Propriedade (Segurança Crítica):
    // Garante que o usuário logado é realmente o dono deste agendamento.
    // Impede que o Usuário A cancele o agendamento do Usuário B sabendo apenas o ID.
    if (appt.customerId !== customerId) return res.status(403).json({ message: "Não autorizado" });

    // 3. Atualiza o status no banco
    const updated = await prisma.appointment.update({
      where: { id },
      data: { status: "cancelled" }
    });
    
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao cancelar agendamento' });
  }
});

export default router;