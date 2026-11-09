import { z } from "zod";
import { email } from "../../shared/schemas.js";

export const collaboratorInput = z.object({ email });
