import { Router } from 'express';
import prisma from '../prismaClient';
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
    const { clientName, clientEmail, date, serviceId, businessId, customerId } = req.body;

    if (!date || !serviceId || !businessId) {
      return res.status(400).json({ error: "Dados incompletos" });
    }

    const appt = await prisma.appointment.create({
      data: { 
        date: new Date(date), 
        serviceId,
        businessId,
        customerId: customerId || null,
        clientName,
        clientEmail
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
        include: { service: true, customer: true },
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
  try {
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
    await prisma.appointment.delete({ where: { id } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao deletar' });
  }
});

export default router;