import { Router } from 'express';
import prisma from '../prismaClient';
import { publicCustomerSelect } from '../lib/publicFields';
import { getAvailability } from '../lib/availability';
import { optionalCustomerId } from '../middlewares/customerAuthMiddleware';
import { authMiddleware, BusinessRequest } from '../middlewares/authMiddleware';

const router = Router();

/*
  Rotas de Agendamentos (Appointments)

  Descrição geral:
  - Este módulo expõe endpoints para criar, listar, atualizar e deletar agendamentos.
  - A maioria das operações que alteram dados ou listam por negócio exige autenticação
    (authMiddleware), que anexa o objeto Business em req.business.
  - Utiliza Prisma (prismaClient) para interagir com o banco de dados.
*/

/**
 * @swagger
 * tags:
 *   - name: Appointments
 *     description: Gerenciamento de Agendamentos
 */

/*
  Documento Swagger para POST /api/appointments e GET /api/appointments.
  Observe que a documentação OpenAPI fica acima das rotas correspondentes.
*/

/**
 * @swagger
 * /api/appointments:
 *   post:
 *     summary: Criar um novo agendamento
 *     tags: [Appointments]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - date
 *               - serviceId
 *               - businessId
 *             properties:
 *               date:
 *                 type: string
 *               serviceId:
 *                 type: string
 *               businessId:
 *                 type: string
 *               clientName:
 *                 type: string
 *               clientEmail:
 *                 type: string
 *     responses:
 *       200:
 *         description: Agendamento criado
 */

/*
  Rota POST /:
  - Finalidade: criar um agendamento.
  - Corpo esperado: { date, serviceId, businessId, clientName?, clientEmail?, customerId? }.
  - Validação mínima: date, serviceId e businessId são obrigatórios.
  - Resposta: objeto do agendamento criado ou erro 4xx/5xx.
*/
router.post('/', async (req, res) => {
  try {
    const { clientName, clientEmail, date, serviceId, businessId, notes } = req.body;
    // O cliente vem do token (se estiver logado), nunca do corpo: senão daria para agendar em nome de outra pessoa
    const customerId = optionalCustomerId(req);

    if (!date || !serviceId || !businessId) {
      return res.status(400).json({ error: "Dados incompletos" });
    }

    // O serviço precisa existir e pertencer ao negócio informado
    const service = await prisma.service.findUnique({ where: { id: serviceId } });
    if (!service || service.businessId !== businessId) {
      return res.status(400).json({ error: "Serviço inválido para este negócio" });
    }

    // O horário precisa estar livre (mesma regra da rota de horários)
    const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(String(date));
    if (!match) return res.status(400).json({ error: "Data inválida" });
    const slots = await getAvailability(serviceId, match[1]);
    const slot = slots?.find((s) => s.time === match[2]);
    if (!slot || !slot.available) {
      return res.status(409).json({ error: "Este horário não está mais disponível" });
    }

    const appt = await prisma.appointment.create({
      data: {
        date: new Date(date),
        serviceId,
        businessId,
        customerId: customerId || null,
        clientName,
        clientEmail,
        notes: notes || null,
      }
    });

    res.json(appt);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao criar agendamento' });
  }
});

/*
  Rota GET /:
  - Finalidade: listar agendamentos do negócio autenticado.
  - Autenticação: sim (authMiddleware).
  - Uso: o middleware anexa req.business com o negócio logado; usamos businessId para filtrar.
  - Resposta: lista de agendamentos com service e customer incluídos, ordenados por data.
*/
router.get('/', authMiddleware, async (req: BusinessRequest, res) => {
  try {
    const businessId = req.business?.id;
    if (!businessId) return res.status(401).json({ error: "ID não encontrado" });

    const list = await prisma.appointment.findMany({ 
        where: { businessId }, 
        include: { service: true, customer: { select: publicCustomerSelect } },
        orderBy: { date: 'asc' }
    });
    res.json(list);
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar agendamentos" });
  }
});

/*
  Rota PUT /:id:
  - Finalidade: atualizar campos do agendamento (ex: status, date).
  - Autenticação: sim.
  - Parâmetros: id do agendamento na URL.
  - Corpo esperado: { status?, date? }.
  - Resposta: agendamento atualizado ou erro.
*/
router.put('/:id', authMiddleware, async (req: BusinessRequest, res) => {
  const { id } = req.params;
  const { status, date } = req.body;
  const ALLOWED = ['scheduled', 'confirmed', 'completed', 'cancelled', 'no_show'];
  try {
    // Só o negócio dono do agendamento pode alterá-lo
    const appt = await prisma.appointment.findUnique({ where: { id } });
    if (!appt || appt.businessId !== req.business?.id) {
      return res.status(404).json({ error: 'Agendamento não encontrado' });
    }
    if (status !== undefined && !ALLOWED.includes(status)) {
      return res.status(400).json({ error: 'Status inválido' });
    }
    const updated = await prisma.appointment.update({
        where: { id },
        data: { status, date: date ? new Date(date) : undefined }
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Erro ao atualizar' });
  }
});

/*
  Rota DELETE /:id:
  - Finalidade: remover um agendamento.
  - Autenticação: sim.
  - Parâmetros: id do agendamento na URL.
  - Resposta: { success: true } em caso de sucesso.
*/
router.delete('/:id', authMiddleware, async (req: BusinessRequest, res) => {
  const { id } = req.params;
  try {
    // Só o negócio dono do agendamento pode excluí-lo
    const appt = await prisma.appointment.findUnique({ where: { id } });
    if (!appt || appt.businessId !== req.business?.id) {
      return res.status(404).json({ error: 'Agendamento não encontrado' });
    }
    await prisma.appointment.delete({ where: { id } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao deletar' });
  }
});

export default router;