import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import prisma from "../prismaClient";
import { getJwtSecret } from "../lib/jwt";

/*
  Middleware de autenticação para rotas que exigem um cliente (Customer) autenticado.

  Fluxo resumido:
  1) Lê o header Authorization no formato "Bearer <token>".
  2) Verifica e decodifica o JWT usando a chave JWT_SECRET.
  3) Valida se o payload contém customerId.
  4) Busca o registro do cliente no banco (Prisma).
  5) Anexa o objeto customer na requisição (req.customer) e chama next().
  6) Em caso de erro (token ausente, inválido ou cliente não encontrado),
     retorna 401 com mensagem apropriada.
*/


// Interface estendida da Request para permitir acesso tipado a req.customer
export interface CustomerRequest extends Request {
  // customer será o registro completo retornado pelo Prisma (opcional)
  customer?: {
    id: string;
    name: string;
    email: string;
    password?: string;
    createdAt?: Date;
    // outros campos do model Customer podem aparecer aqui
    [key: string]: any;
  };
}

export async function customerAuthMiddleware(req: CustomerRequest, res: Response, next: NextFunction) {
  // Espera header no formato: "Authorization: Bearer <token>"
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Unauthorized: Token missing" });
  }

  const token = auth.split(" ")[1];

  try {
    // Verifica a assinatura do token e obtém o payload
    const payload: any = jwt.verify(token, getJwtSecret());

    // Garante que o token possui customerId (pertence a um cliente)
    if (!payload || !payload.customerId) {
      return res.status(401).json({ message: "Invalid token: Not a customer token" });
    }

    // Busca o cliente no banco de dados para anexar à requisição
    const customer = await prisma.customer.findUnique({ where: { id: payload.customerId } });

    if (!customer) {
      return res.status(401).json({ message: "Customer not found" });
    }

    // Anexa o objeto customer (completos campos retornados pelo Prisma)
    req.customer = customer;
    next();
  } catch (err) {
    // Token inválido, expirado ou erro na verificação
    return res.status(401).json({ message: "Invalid token" });
  }
}

/**
 * Lê o cliente do token, se houver um token de cliente válido. Não bloqueia a requisição.
 * Usado no agendamento, que aceita visitantes: o customerId vem do token, nunca do corpo da requisição.
 */
export function optionalCustomerId(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Bearer ")) return null;
  try {
    const payload: any = jwt.verify(auth.split(" ")[1], getJwtSecret());
    return typeof payload?.customerId === "string" ? payload.customerId : null;
  } catch {
    return null;
  }
}
