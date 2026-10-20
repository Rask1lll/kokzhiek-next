import { z } from "zod";
import { optionalQuery } from "../../shared/schemas.js";

export const membersQuery = z.object({ role: optionalQuery(z.enum(["student", "teacher"])) });
export type MembersQuery = z.output<typeof membersQuery>;
