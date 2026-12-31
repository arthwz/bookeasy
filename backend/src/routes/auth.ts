/**
 * ROTAS DE AUTENTICAÇÃO E PERFIL
 * 
 * Este arquivo gerencia todas as rotas relacionadas a autenticação e perfil de usuários:
 * 
 * BUSINESS (Administradores/Empresas):
 * - POST /api/auth/register - Registra um novo negócio/empresa
 * - POST /api/auth/login - Login de negócio/empresa
 * - GET /api/auth/me - Obtém dados do perfil do negócio logado (protegido)
 * - PUT /api/auth/me - Atualiza dados do perfil do negócio (protegido)
 * 
 * CUSTOMER (Clientes):
 * - POST /api/auth/customer/register - Registra um novo cliente
 * - POST /api/auth/customer/login - Login de cliente
 * 
 * Utiliza:
 * - bcryptjs para hash de senhas
 * - jsonwebtoken (JWT) para autenticação via token
 * - Prisma ORM para acesso ao banco de dados
 * - authMiddleware para proteger rotas que exigem autenticação
 */

import express from "express";
import prisma from "../prismaClient"; // Cliente Prisma
import bcrypt from "bcryptjs"; // Hash de senha
import jwt from "jsonwebtoken"; // Token JWT
import { authMiddleware, BusinessRequest } from "../middlewares/authMiddleware";

const router = express.Router();

import { getJwtSecret } from "../lib/jwt";

/**
 * @swagger
 * tags:
 *   - name: Auth
 *     description: Autenticação e Perfil
 */

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Registra um novo negócio (Admin)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Negócio criado
 */
router.post("/register", async (req, res) => {
  try {
  const { name, email, password } = req.body;

  if (!email || !password || !name)
    return res.status(400).json({ message: "Campos obrigatórios faltando" });

  const existing = await prisma.business.findUnique({ where: { email } });
  if (existing)
    return res.status(400).json({ message: "Email já cadastrado" });

  const hash = await bcrypt.hash(password, 10);

  const business = await prisma.business.create({
    data: { name, email, password: hash }
  });

  const token = jwt.sign(
    { businessId: business.id },
    getJwtSecret(),
    { expiresIn: "7d" }
  );

  res.json({
    token,
    business: {
      id: business.id,
      name: business.name,
      email: business.email
    }
  });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erro ao registrar negócio" });
  }
});

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login de Negócio
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Sucesso
 */
router.post("/login", async (req, res) => {
  try {
  const { email, password } = req.body;

  const business = await prisma.business.findUnique({ where: { email } });
  if (!business)
    return res.status(400).json({ message: "Credenciais inválidas" });

  const ok = await bcrypt.compare(password, business.password);
  if (!ok)
    return res.status(400).json({ message: "Credenciais inválidas" });

  const token = jwt.sign(
    { businessId: business.id },
    getJwtSecret(),
    { expiresIn: "7d" }
  );

  res.json({
    token,
    business: {
      id: business.id,
      name: business.name,
      email: business.email
    }
  });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erro no login" });
  }
});

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Perfil do negócio logado
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dados do perfil
 */
router.get("/me", authMiddleware, async (req: BusinessRequest, res) => {
  const business = req.business;
  if (!business)
    return res.status(404).json({ message: "Negócio não encontrado" });

  res.json({
    id: business.id,
    name: business.name,
    email: business.email,
    description: business.description,
    address: business.address,
    phone: business.phone
  });
});

/**
 * @swagger
 * /api/auth/me:
 *   put:
 *     summary: Atualizar perfil
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               address:
 *                 type: string
 *               phone:
 *                 type: string
 *     responses:
 *       200:
 *         description: Atualizado
 */
router.put("/me", authMiddleware, async (req: BusinessRequest, res) => {
  try {
    const { name, description, address, phone } = req.body;
    const businessId = req.business?.id;

    const updated = await prisma.business.update({
      where: { id: businessId },
      data: { name, description, address, phone }
    });

    res.json({
      id: updated.id,
      name: updated.name,
      email: updated.email,
      description: updated.description,
      address: updated.address,
      phone: updated.phone
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erro ao atualizar perfil" });
  }
});

/**
 * @swagger
 * /api/auth/customer/register:
 *   post:
 *     summary: Registro de Cliente
 *     tags: [Auth]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Cliente criado
 */
router.post("/customer/register", async (req, res) => {
  const { name, email, password } = req.body;

  if (!email || !password || !name)
    return res.status(400).json({ message: "Campos obrigatórios faltando" });

  try {
    const existing = await prisma.customer.findUnique({ where: { email } });
    if (existing)
      return res.status(400).json({ message: "Email já cadastrado" });

    const hash = await bcrypt.hash(password, 10);

    const customer = await prisma.customer.create({
      data: { name, email, password: hash }
    });

    const token = jwt.sign(
      { customerId: customer.id },
      getJwtSecret(),
      { expiresIn: "30d" }
    );

    res.json({
      token,
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erro ao registrar cliente" });
  }
});

/**
 * @swagger
 * /api/auth/customer/login:
 *   post:
 *     summary: Login de Cliente
 *     tags: [Auth]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Sucesso
 */
router.post("/customer/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const customer = await prisma.customer.findUnique({ where: { email } });
    if (!customer)
      return res.status(400).json({ message: "Credenciais inválidas" });

    const ok = await bcrypt.compare(password, customer.password);
    if (!ok)
      return res.status(400).json({ message: "Credenciais inválidas" });

    const token = jwt.sign(
      { customerId: customer.id },
      getJwtSecret(),
      { expiresIn: "30d" }
    );

    res.json({
      token,
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erro no login" });
  }
});

export default router;
