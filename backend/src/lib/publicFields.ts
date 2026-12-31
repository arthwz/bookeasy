/**
 * Campos públicos de Business e Customer.
 *
 * Antes, as rotas usavam `include: { business: true }` e `include: { customer: true }`,
 * o que enviava o registro inteiro na resposta, inclusive o hash da senha.
 * Use estes selects sempre que um negócio ou cliente for incluído em outra consulta.
 */
export const publicBusinessSelect = {
  id: true,
  name: true,
  description: true,
  address: true,
  phone: true,
} as const;

export const publicCustomerSelect = {
  id: true,
  name: true,
  email: true,
} as const;
