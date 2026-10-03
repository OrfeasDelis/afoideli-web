# EnquiryForm

The contextual enquiry: request type, attached products, showroom, who is asking, contact details and consent, with an error summary and an honest demo confirmation.

**Status:** proposed (the live contact form has name, phone, email, message).

## Anatomy
Request type as four choice cards (Πληροφορίες · Δείγματα · Μελέτη έργου · Ραντεβού showroom) · «Σχετικά με» chips (from the page or the shortlist, removable) · showroom select (Περιστέρι, Κολωνάκι, όποιο εξυπηρετεί) · role select · name*, email*, phone, project area, message · consent* · submit.

## Context
Every enquiry action on a product page (`data-ad-enquire="info|samples|project|showroom"`) selects the request type, adds that product to «Σχετικά με» (from the range explorer: the exact colour and surface), scrolls to the form and moves focus to its title. A showroom button can preselect its showroom (`data-showroom`). Visitors can remove any attached item.

## Validation
On submit: an error summary at the top (`ad-notice--error`, focused) with links to each field; inline messages that say how to fix («Συμπληρώστε email της μορφής name@example.com.»); `aria-invalid` and `aria-describedby` on fields. Once shown, an error clears as soon as the field is fixed (while typing), so nothing jumps under the pointer when the visitor moves on; blur re-checks the message. Required fields are the unmarked ones; optional ones say «(προαιρετικό)».

## Demo behaviour
In this system the form never sends. After a valid submit it shows «Δοκιμαστική λειτουργία: το αίτημα ΔΕΝ στάλθηκε» and what would have been sent.

## Copy rules
No promises the business hasn't confirmed (response times, sample delivery, free shipping).
