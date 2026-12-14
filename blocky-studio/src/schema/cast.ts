// Data contract for characters (cast.json). Shared by the browser engine and the Node validator.
import { z } from "zod";

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "expected a #rrggbb colour");
export const HAIR_STYLES = ["sidePart", "bob", "long", "ponytail", "tufts", "bun", "curly", "spikyTop", "bald", "beanie", "rainHat", "helmet", "laurel", "viking", "vikingChief", "paperHat", "braids"] as const;
export const BEARD_STYLES = ["full", "braided", "long"] as const;

const torso = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("plain"), color: hex }).strict(),
  z.object({ kind: z.literal("varsity"), color: hex, strip: hex, trim: hex.optional() }).strict(),
  z.object({ kind: z.literal("stripes"), color: hex, color2: hex, bands: z.number().int().min(2).max(12).optional() }).strict(),
  z.object({ kind: z.literal("plaid"), color: hex, color2: hex }).strict(),
  z.object({ kind: z.literal("coat"), color: hex, trim: hex }).strict(),
  z.object({ kind: z.literal("fur"), color: hex, fur: hex, trim: hex }).strict(),
  z.object({ kind: z.literal("apron"), color: hex, apron: hex, trim: hex }).strict(),
]);

export const characterDef = z.object({
  skin: hex,
  /** overall size; 1 = the standard 5.2-stud avatar (1.35 = a huge caveman) */
  scale: z.number().min(0.4).max(2.5).optional(),
  hair: z.object({ style: z.enum(HAIR_STYLES), color: hex }).strict(),
  /** a 3D beard hanging from the chin (the mouth stays visible above it) */
  beard: z.object({ style: z.enum(BEARD_STYLES), color: hex }).strict().optional(),
  outfit: z.object({
    torso,
    sleeves: z.object({ color: hex, length: z.number().min(0).max(1).optional(), cuff: hex.optional() }).strict().optional(),
    legs: z.object({ color: hex, length: z.number().min(0).max(1).optional(), shoes: hex.optional(), wraps: hex.optional() }).strict(),
    /** a fluffy fur mantle over the shoulders */
    mantle: hex.optional(),
    /** a cape hanging behind the back */
    cape: hex.optional(),
  }).strict(),
}).strict();

export const castFile = z.record(z.string().regex(/^[a-z][a-zA-Z0-9_]*$/), characterDef);
export type CharacterDef = z.infer<typeof characterDef>;
export type CastFile = z.infer<typeof castFile>;
