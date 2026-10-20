import { z } from "zod";
import { id, optionalQuery } from "../../shared/schemas.js";

export const usersQuery = z.object({
  search: optionalQuery(z.string().trim().max(255)),
  role_id: optionalQuery(z.coerce.number().int()),
});
export type UsersQuery = z.output<typeof usersQuery>;

export const roleInput = z.object({ role_id: id });
