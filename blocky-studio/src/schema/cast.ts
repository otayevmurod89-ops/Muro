// Data contract for characters (cast.json). Shared by the browser engine and the Node validator.
import { z } from "zod";

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "expected a #rrggbb colour");
export const HAIR_STYLES = ["sidePart", "bob", "long", "ponytail", "tufts", "bun", "curly", "spikyTop", "bald", "beanie", "rainHat", "helmet", "laurel", "viking", "vikingChief", "paperHat", "braids", "hardHat", "nemes", "egyptWig", "headCloth", "curlySoft"] as const;
export const BEARD_STYLES = ["full", "braided", "long", "pharaoh"] as const;

const torso = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("plain"), color: hex }).strict(),
  z.object({ kind: z.literal("varsity"), color: hex, strip: hex, trim: hex.optional() }).strict(),
  z.object({ kind: z.literal("stripes"), color: hex, color2: hex, bands: z.number().int().min(2).max(12).optional() }).strict(),
  z.object({ kind: z.literal("plaid"), color: hex, color2: hex }).strict(),
  z.object({ kind: z.literal("coat"), color: hex, trim: hex }).strict(),
  z.object({ kind: z.literal("fur"), color: hex, fur: hex, trim: hex }).strict(),
  z.object({ kind: z.literal("apron"), color: hex, apron: hex, trim: hex }).strict(),
  /** a high-visibility work vest over a T-shirt (color): vest = fluorescent colour, stripe = reflective bands */
  z.object({ kind: z.literal("hivis"), color: hex, vest: hex, stripe: hex }).strict(),
  /** bare chest (color = skin) under a 3D Egyptian broad collar: collar = the gold, gem = the inlay colour */
  z.object({ kind: z.literal("collar"), color: hex, collar: hex, gem: hex }).strict(),
  /** bare chest (color = skin), optionally with a rope slung across it */
  z.object({ kind: z.literal("bare"), color: hex, strap: hex.optional() }).strict(),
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
    legs: z.object({ color: hex, length: z.number().min(0).max(1).optional(), shoes: hex.optional(), wraps: hex.optional(),
      /** a pleated linen kilt round the hips (color = the legs' skin; shoes become sandals) and its belt */
      kilt: hex.optional(), belt: hex.optional() }).strict(),
    /** a fluffy fur mantle over the shoulders */
    mantle: hex.optional(),
    /** a cape hanging behind the back */
    cape: hex.optional(),
    /** metal bands on the upper arms and wrists */
    armbands: hex.optional(),
    /** long coat tails from the waist to the knees, open at the front (trim = gold edging and buttons) */
    coatTails: z.object({ color: hex, trim: hex }).strict().optional(),
    /** turned-back cuffs at the sleeve ends (trim = an edging) */
    cuffs: z.object({ color: hex, trim: hex.optional() }).strict().optional(),
    /** a real cloth apron: bib, pocket, ties and a skirt to the knees */
    apron: hex.optional(),
    /** a cloth sash round the waist, knotted at the hip */
    sash: hex.optional(),
    /** tall boots with a folded top */
    boots: hex.optional(),
    /** no loose shirt hem over the waistband (it is added to every clothed torso otherwise) */
    tucked: z.boolean().optional(),
  }).strict(),
  /** a hat over the hair: tricorn (felt colour, trim = gold braid), bandana (cloth, trim = dots), sailorCap (top, trim = band) */
  hat: z.object({ style: z.enum(["tricorn", "bandana", "sailorCap"]), color: hex, trim: hex.optional() }).strict().optional(),
  /** a black eye patch over the right eye */
  eyepatch: z.boolean().optional(),
}).strict();

export const castFile = z.record(z.string().regex(/^[a-z][a-zA-Z0-9_]*$/), characterDef);
export type CharacterDef = z.infer<typeof characterDef>;
export type CastFile = z.infer<typeof castFile>;
