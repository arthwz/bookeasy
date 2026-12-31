/**
 * Chave dos tokens JWT, lida em um só lugar.
 *
 * Antes, auth.ts e customerAuthMiddleware.ts liam JWT_SECRET quando o arquivo era carregado
 * (antes do dotenv rodar, por causa da ordem dos imports) e caíam no valor "secret", enquanto
 * authMiddleware.ts lia na hora da requisição. Assim um token podia ser assinado com uma chave
 * e verificado com outra. Aqui a chave é lida sempre na hora do uso.
 */
let warned = false;

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET não definido. Configure a variável de ambiente antes de subir em produção.");
  }
  if (!warned) {
    console.warn("⚠️  JWT_SECRET não definido no .env. Usando uma chave de desenvolvimento.");
    warned = true;
  }
  return "dev-secret-change-me";
}
