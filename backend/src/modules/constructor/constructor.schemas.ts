import { z } from "zod";
import { WIDGET_TYPES } from "../../shared/constants.js";
import { id, json, position } from "../../shared/schemas.js";

const layoutType = z.string().trim().min(1).max(50);

export const blockInput = z.object({ layout_type: layoutType });
export const blockPatch = z.object({ layout_type: layoutType.optional(), style: json.optional() });
export type BlockPatch = z.output<typeof blockPatch>;

export const widgetInput = z.object({
  type: z.enum(WIDGET_TYPES),
  data: json.default({}),
  row: position.default(0),
  column: position.default(0),
  parent_id: id.nullish(),
});
export type WidgetInput = z.output<typeof widgetInput>;

/** То же самое вместе с файлом: в multipart числа приходят строками. */
const formPosition = z.coerce.number().pipe(position).default(0);
export const widgetForm = widgetInput.extend({ row: formPosition, column: formPosition });

export const widgetPatch = z.object({ data: json.optional(), row: position.optional(), column: position.optional() });
export type WidgetPatch = z.output<typeof widgetPatch>;

export const moveInput = z.object({ block_id: id, row: position, column: position });
export type MoveInput = z.output<typeof moveInput>;

export const swapInput = z.object({ first_id: id, second_id: id });
export type SwapInput = z.output<typeof swapInput>;

export const childrenOrder = z.array(z.object({ id, row: position, column: position })).max(5000);
export type ChildrenOrder = z.output<typeof childrenOrder>;
