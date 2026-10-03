# Feedback

Notices and live messages: error summary, confirmation, demo status, unknown availability, inline field errors and the toast.

**Status:** proposed.

## Rules
- Every status has an icon and words; colour is never the only signal.
- Error: `color-feedback-error` text and border on `color-feedback-error-subtle`.
- Confirmation: `color-feedback-success` (blue-teal, off the red-green axis) on `color-feedback-success-subtle`.
- Neutral (demo status, unknown availability, limitations): `color-feedback-notice-subtle` with primary text. Unknown availability is not an error.
- Toast: inverse, bottom-centre, `role="status"`, 2.6s, never the only record of something important.
- No coloured left-border cards.
