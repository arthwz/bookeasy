import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import prisma from "../prismaClient";
import { getJwtSecret } from "../lib/jwt";

/*
  Middleware de autenticação para rotas que exigem um "business" autenticado.

  Fluxo:
  1. Lê a chave secreta (JWT_SECRET) — ler dentro da função garante que o dotenv
     já foi inicializado em outro lugar da aplicação.
  2. Extrai o token do header Authorization (Bearer <token>).
  3. Verifica/decodifica o token com jwt.verify.
  4. Valida se o payload contém businessId.
  5. Busca o registro completo do business no banco (Prisma).
  6. Anexa o objeto business (com todos os campos) em req.business e chama next().
  7. Em caso de falha em qualquer passo, retorna 401 com mensagem apropriada.
*/

// Interface estendida da Request para permitir acesso tipado a req.business
export interface BusinessRequest extends Request {
  // O objeto business é opcional na request e representa o registro completo
  // retornado pelo Prisma (id, name, email, description, address, phone, etc).
  business?: {
    id: string;
    name: string;
    email: string;
    password?: string;
    description?: string | null;
    address?: string | null;
    phone?: string | null;
  };
}

export async function authMiddleware(req: BusinessRequest, res: Response, next: NextFunction) {
  // Ler a chave secreta aqui garante que ela já foi carregada pelo dotenv
  const secret = getJwtSecret();
  
  // Espera header no formato: "Authorization: Bearer <token>"
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Unauthorized: Token missing" });
  }

  const token = auth.split(" ")[1];

  try {
    // Verifica assinatura e obtém payload do JWT
    const payload: any = jwt.verify(token, secret);
    
    // Garante que o token pertence a um business (contém businessId)
    if (!payload || !payload.businessId) {
      return res.status(401).json({ message: "Invalid token: Not a business user" });
    }
    
    // Busca o registro completo do business no banco para anexar à req
    const business = await prisma.business.findUnique({ where: { id: payload.businessId } });
    
    if (!business) {
      return res.status(401).json({ message: "Business not found" });
    }
    
    // Anexa o objeto business (com todos os campos) à requisição
    req.business = business;
    next();
  } catch (err) {
    // Erro ao validar token (assinatura inválida, expirado, etc.)
    return res.status(401).json({ message: "Invalid token signature" });
  }
}