# Afoi Deli Website — First Iteration Brief

Plan the first iteration of the Afoi Deli website. **Don't write code yet.**

## Design system

Read the [Afoi Deli design system](https://claude.ai/artifact/5tF3ffSAT6ZmbkqmSmoJtb). Turning its tokens, fonts and components into code must be the **first item in the build checklist**.

Use this design system for every color, typeface, spacing value and component. Don't invent styles; if something is missing, list it instead of improvising.

## Reference material and layouts

Reference material is in `reference/`.

Follow the artboards I picked in the [layout reference](https://claude.ai/artifact/4LoB54HMpCL67SZKFTuHYG). The elements and sections with a drawn checkmark are the ones I liked the most.

Layouts should be editorial and image-led, in the spirit of Mutina, Cedit, Quadrodesign and Sant'Agostino.

## Stack and content architecture

- **Framework:** Next.js, using App Router and TypeScript.
- **Content:** All content in local JSON behind one data layer (`lib/content`), so it can later point at headless WordPress without touching templates.
- **Product pages:** Data-driven, with one template per page type, generated from content files and never hand-written.
- **Seed content:** 3 brands × 2 collections × 3 products, with all copy marked `[PLACEHOLDER]`.
- **Specifications:** Never invent specs.

## Pages

- Home
- Brands index
- Brand
- Collection
- Product, including:
  - Formats
  - Finishes
  - Specs
  - Downloads
  - “Request a sample” CTA
  - “Book a showroom visit” CTA
- Inspiration / projects
- Showrooms: Peristeri and Kolonaki
- The Material Atelier
- About
- Contact

## Languages

**To confirm:** Greek + English?

## Required deliverables

Write `SITE_PLAN.md` with:

1. Sitemap and URLs.
2. The brand / collection / product schema.
3. Components mapped to the design system.
4. A numbered build checklist, beginning with turning the design system's tokens, fonts and components into code.

Put the design and content rules into `CLAUDE.md`.

**Then stop for my review.**
