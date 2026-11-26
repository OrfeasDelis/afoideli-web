// The demo records the package's previews call their templates with (C[0] to C[3], M[0] to M[2], the kitchen), named,
// and found by id so that a change to the demo's order fails here, naming the record, rather than showing another one.
import { byId, demo, required } from "./data";

export const pierreVive = byId(demo.collections, "pierre-vive", "collection");
export const sensiTerre = byId(demo.collections, "sensiterre", "collection");
export const kore = byId(demo.collections, "kore", "collection");
export const giant = byId(demo.collections, "giant", "collection");

export const highline = byId(demo.models, "highline", "model");
export const backwall = byId(demo.models, "backwall", "model");
export const flow = byId(demo.models, "flow", "model");

export const kitchen = demo.kitchen;

/** Highline's photographs, the gallery the previews show. */
export const highlineGallery = required(highline.gallery, "highline gallery");

/** Pierre Vive's material images for one colour on one surface image. */
export function pierreViveMaterial(colour: string, surface: string): { readonly src: string; readonly swatch: string } {
  const material: Readonly<Record<string, Readonly<Record<string, { readonly src: string; readonly swatch: string }>> | undefined>> =
    required(pierreVive.material, "pierre-vive material");
  return required(material[colour]?.[surface], `pierre-vive material ${colour} ${surface}`);
}
