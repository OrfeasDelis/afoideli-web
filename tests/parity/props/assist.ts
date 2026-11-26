// tpl.assist's argument as Assist's props. The template writes its heading and sentence from the original design
// package's dictionary (assistTitle, assistBody) and the Peristeri showroom's first phone; on the site the heading and
// sentence are content (the site record's assist, lib/content/schemas/site.ts), since the original's text makes a
// claim no source supports, and the phone comes from a showroom record. For the comparison the props carry the
// original's own text and the demo showroom's phone, with its tel: address written as the original's showroom card
// writes it (phoneLink). Only the visit action's label is the component's own (ds.visit).
import * as z from "zod";
import type { AssistProps } from "@/components/ui/Assist";
import type { LinkView } from "@/components/ui/types";
import { phoneLink } from "@/components/site/contact-links";
import { byId, demo, systemWord } from "../component-parity.ts";
import { LangOption } from "@/components/ds-preview/demo/schemas";

const AssistArgs = z.tuple([LangOption]);

/** A demo showroom's phone as a link, as the original's templates write it. */
export function demoPhone(showroom: string, index: number): LinkView {
  const phone = byId(demo.showrooms, showroom, "showroom").phones.at(index);
  if (phone === undefined) throw new Error(`The demo showroom ${showroom} has no phone ${index}`);
  return phoneLink(phone);
}

/** Assist's props for one call of tpl.assist({ lang }): its own text, the visit action to "#", Peristeri's phone. */
export function assistProps(args: readonly unknown[]): AssistProps {
  const [{ lang }] = AssistArgs.parse(args);
  return {
    title: systemWord(lang, "assistTitle"),
    body: systemWord(lang, "assistBody"),
    visitHref: "#",
    phone: demoPhone("peristeri", 0),
  };
}
