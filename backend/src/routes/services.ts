/**
 * ROTAS DE GERENCIAMENTO DE SERVIÇOS
 * 
 * Este arquivo gerencia todas as operações CRUD (Create, Read, Update, Delete) de serviços.
 * 
 * ROTAS PÚBLICAS (Sem autenticação):
 * - GET /api/services - Lista todos os serviços disponíveis
 *   * Inclui dados da empresa proprietária de cada serviço
 *   * Acessível para qualquer usuário (permite navegação/pesquisa)
 * 
 * - GET /api/services/:id - Obtém detalhes de um serviço específico
 *   * Retorna dados completos do serviço e empresa
 *   * Útil para página de detalhes antes do agendamento
 * 
 * ROTAS PROTEGIDAS (Requer autenticação de Business/Admin):
 * - POST /api/services - Cria um novo serviço
 *   * Vincula automaticamente ao negócio autenticado
 *   * Validação de campos obrigatórios: name, price, durationMin
 * 
 * - PUT /api/services/:id - Atualiza um serviço existente
 *   * Verificação de propriedade (só dono pode editar)
 *   * Atualização parcial permitida
 * 
 * - DELETE /api/services/:id - Remove um serviço
 *   * Verificação de propriedade (só dono pode deletar)
 *   * Segurança contra deleção não autorizada
 * 
 * SEGURANÇA:
 * - Rotas de modificação protegidas por authMiddleware
 * - Validação de propriedade impede alteração de serviços de outras empresas
 * - Retorna 404 (Not Found) ao invés de 403 para não expor existência
 */

import express from "express";
import prisma from "../prismaClient";
import { authMiddleware, BusinessRequest } from "../middlewares/authMiddleware";
import { publicBusinessSelect } from "../lib/publicFields";
import { getAvailability, todayISO } from "../lib/availability";

const router = express.Router();

/**
 * @swagger
 * tags:
 *   - name: Services
 *     description: Gerenciamento de Serviços
 */

/**
 * @swagger
 * /api/services:
 *   get:
 *     summary: Lista todos os serviços públicos
 *     tags: [Services]
 *     responses:
 *       200:
 *         description: Lista de serviços retornada com sucesso
 */
// Rota pública: Qualquer um pode ver a lista de serviços
router.get("/", async (req, res) => {
  try {
    // Busca todos os serviços e faz um JOIN com a tabela Business
    // para trazer os dados da empresa dona do serviço junto.
    const services = await prisma.service.findMany({
      include: { business: { select: publicBusinessSelect } }
    });

    res.json(services);
  } catch (error) {
    console.error("Erro ao listar serviços:", error);
    res.status(500).json({ message: "Erro interno ao listar serviços" });
  }
});

/**
 * @swagger
 * /api/services/{id}/availability:
 *   get:
 *     summary: Horários de um serviço em um dia, com os já reservados marcados como indisponíveis
 *     tags: [Services]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: date
 *         required: false
 *         description: Data no formato YYYY-MM-DD. Padrão é hoje.
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Lista de horários { time, available }
 */
// Rota pública: horários livres e ocupados de um serviço em um dia
router.get("/:id/availability", async (req, res) => {
  try {
    const date = typeof req.query.date === "string" ? req.query.date : todayISO();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: "Data inválida. Use YYYY-MM-DD" });
    }
    const slots = await getAvailability(req.params.id, date);
    if (!slots) return res.status(404).json({ message: "Service not found" });
    res.json({ date, slots });
  } catch (error) {
    console.error("Erro ao calcular horários:", error);
    res.status(500).json({ message: "Erro interno" });
  }
});

/**
 * @swagger
 * /api/services/{id}:
 *   get:
 *     summary: Obtém detalhes de um serviço específico
 *     tags: [Services]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Detalhes do serviço
 */
// Rota pública: Detalhes de um único serviço pelo ID
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    // Busca pelo ID (Primary Key) e inclui dados da empresa
    const service = await prisma.service.findUnique({
      where: { id },
      include: { business: { select: publicBusinessSelect } }
    });

    // Validação: Se não achar nada no banco, retorna 404
    if (!service) return res.status(404).json({ message: "Service not found" });

    res.json(service);
  } catch (error) {
    console.error("Erro ao buscar serviço:", error);
    res.status(500).json({ message: "Erro interno" });
  }
});

/**
 * @swagger
 * /api/services:
 *   post:
 *     summary: Cria um novo serviço (Apenas Admin)
 *     tags: [Services]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - price
 *               - durationMin
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *               durationMin:
 *                 type: number
 *     responses:
 *       201:
 *         description: Serviço criado com sucesso
 */
// Rota Protegida (POST): Criação de serviço
// O 'authMiddleware' garante que req.business esteja preenchido
router.post("/", authMiddleware, async (req: BusinessRequest, res) => {
  try {
    const { name, description, price, durationMin } = req.body;

    // 1. Validação de Input
    if (!name || !price || !durationMin) {
      return res.status(400).json({
        message: "Campos obrigatórios: name, price, durationMin"
      });
    }

    // 2. Validação de Segurança: Garante que o ID da empresa está no token
    if (!req.business || !req.business.id) {
      return res.status(401).json({ message: "Erro de autenticação" });
    }

    const businessId = req.business.id;

    // 3. Persistência
    // Converte price e duration para Number para garantir tipagem correta no DB
    const service = await prisma.service.create({
      data: {
        name,
        description: description || "", // Fallback para string vazia se nulo
        price: Number(price),
        durationMin: Number(durationMin),
        businessId // Chave estrangeira ligando o serviço à empresa logada
      }
    });

    res.status(201).json(service);
  } catch (error) {
    console.error("ERRO AO CRIAR SERVIÇO:", error);
    res.status(500).json({ message: "Erro ao criar serviço" });
  }
});

// Rota Protegida (PUT): Atualização de serviço
router.put("/:id", authMiddleware, async (req: BusinessRequest, res) => {
  try {
    const { id } = req.params;
    const businessId = req.business?.id; // ID de quem está tentando alterar

    // 1. Verificação de Propriedade (Ownership Check)
    // Busca o serviço existente para ver de quem ele é
    const service = await prisma.service.findUnique({ where: { id } });

    // Se o serviço não existe OU se o dono do serviço for diferente do usuário logado:
    if (!service || service.businessId !== businessId) {
      return res.status(404).json({ message: "Not found" }); // Oculta existência
    }

    // 2. Atualização Parcial
    const updated = await prisma.service.update({
      where: { id },
      data: {
        name: req.body.name,
        description: req.body.description,
        price: req.body.price ? Number(req.body.price) : undefined,
        durationMin: req.body.durationMin
          ? Number(req.body.durationMin)
          : undefined
      }
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: "Erro ao atualizar" });
  }
});

// Rota Protegida (DELETE): Remoção de serviço
router.delete("/:id", authMiddleware, async (req: BusinessRequest, res) => {
  try {
    const { id } = req.params;
    const businessId = req.business?.id;

    // 1. Verificação de Propriedade (Igual ao PUT)
    // Impede que Empresa A delete serviços da Empresa B
    const service = await prisma.service.findUnique({ where: { id } });

    if (!service || service.businessId !== businessId) {
      return res.status(404).json({ message: "Not found" });
    }

    // 2. Remoção
    await prisma.service.delete({ where: { id } });

    res.json({ message: "Deleted" });
  } catch (error) {
    res.status(500).json({ message: "Erro ao deletar" });
  }
});

export default router;
