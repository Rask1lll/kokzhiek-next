import { z } from "zod";

const eventId = z.coerce.number().int().positive().max(2_147_483_647);

/** version_id и event_id - одно и то же: у каждого события свой снимок. */
export const restoreInput = z
  .object({ version_id: eventId.optional(), event_id: eventId.optional(), session_id: eventId.optional() })
  .transform((v) => ({ event: v.event_id ?? v.version_id, session: v.session_id }));

export const compareQuery = z
  .object({
    version_id_1: eventId.optional(),
    version_id_2: eventId.optional(),
    session_id_1: eventId.optional(),
    session_id_2: eventId.optional(),
  })
  .transform((v) => ({
    from: { event: v.version_id_1, session: v.session_id_1 },
    to: { event: v.version_id_2, session: v.session_id_2 },
  }));
