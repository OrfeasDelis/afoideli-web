// The Button preview (design-system/vendor/components/Button/preview.html), with the site's Button, IconButton,
// ArrowLink and InlineLink: three rows of every state, then the row on ink. Each label is the dictionary's word in the
// page's language; the two the preview writes itself (a shortened save label, the sentence around the inline link) stay
// in its Greek. On ink, the preview's own links, styled for the dark ground, are its markup, not a component. The
// buttons are specimens of their states, with nothing behind them, as in the package's preview, so a caption under each
// row names them as the row labels them and says that here they do nothing: the content rules want every control to
// work or to state its limitation next to it.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { ArrowLink, Button, IconButton, InlineLink } from "@/components/ui/Button";
import { demo } from "../demo/data";
import { DemoRow, DemoTitle, gap, PreviewMain, StateCell } from "../parts";
import type { PreviewPageProps } from "../types";

/** The preview's own words, which the dictionary does not hold. */
const SHORT_SAVE = "Προσθήκη στη λίστα";
const SENTENCE = { before: "Διαβάστε την ", link: "πολιτική απορρήτου", after: "." } as const;

interface Cell {
  readonly label: string;
  readonly element: ReactElement;
}

/** Labels as a caption quotes them: «a», «b» and «c». */
function quoteAll(labels: readonly string[]): string {
  const quoted = labels.map((label) => `«${label}»`);
  return quoted.length < 2 ? quoted.join("") : `${quoted.slice(0, -1).join(", ")} and ${quoted[quoted.length - 1]}`;
}

interface RowProps {
  readonly title: string;
  readonly cells: readonly Cell[];
  /** The caption under the row: what its buttons show, and that here they do nothing. */
  readonly note: string;
}

function Row({ title, cells, note }: RowProps): ReactElement {
  return (
    <>
      <DemoTitle above={32}>{title}</DemoTitle>
      <DemoRow bottom>
        {cells.map(({ label, element }) => (
          <StateCell key={label} label={label}>
            {element}
          </StateCell>
        ))}
      </DemoRow>
      <p className="ad-caption" style={{ marginTop: gap(16) }}>
        {note}
      </p>
    </>
  );
}

function InkRow(): ReactElement {
  const ds = useTranslations("ds");
  return (
    <>
      <DemoTitle above={32}>On ink (footer, inverse bands)</DemoTitle>
      <div
        className="ad-inverse"
        style={{
          background: "var(--color-surface-inverse)",
          color: "var(--color-text-inverse)",
          padding: gap(24),
          display: "flex",
          flexWrap: "wrap",
          gap: gap(16),
          alignItems: "center",
        }}
      >
        <a className="ad-btn" href="#" style={{ background: "var(--color-surface-page)", color: "var(--color-text-primary)" }}>
          {ds("book")}
        </a>
        <a className="ad-btn is-focus" href="#" style={{ borderColor: "var(--color-text-inverse)", color: "var(--color-text-inverse)" }}>
          Focus on ink
        </a>
        <ArrowLink href="#">{demo.company.web}</ArrowLink>
      </div>
    </>
  );
}

function PrimaryRow(): ReactElement {
  const ds = useTranslations("ds");
  const tpl = useTranslations("tpl");
  const request = ds("requestSamples");
  const sending = tpl("enquiryForm.sending");
  const ask = tpl("infoPanel.askAbout", { name: "Highline" });
  return (
    <Row
      title="Primary · the one thing the view is for (enquire, request samples, send)"
      cells={[
        { label: "Default", element: <Button variant="primary">{request}</Button> },
        { label: "Hover", element: <Button variant="primary" state="is-hover">{request}</Button> },
        { label: "Focus", element: <Button variant="primary" state="is-focus">{request}</Button> },
        { label: "Disabled", element: <Button variant="primary" disabled>{request}</Button> },
        { label: "Loading", element: <Button variant="primary" busy>{sending}</Button> },
        { label: "Large (52px) · contextual", element: <Button variant="primary" size="lg">{ask}</Button> },
      ]}
      note={`${quoteAll([request, sending, ask])} show the primary button's states and sizes: no form stands behind them, so here they do nothing.`}
    />
  );
}

function SecondaryRow(): ReactElement {
  const ds = useTranslations("ds");
  return (
    <Row
      title="Secondary · alternatives beside a primary"
      cells={[
        { label: "Default", element: <Button variant="secondary" icon="save">{ds("save")}</Button> },
        { label: "Hover", element: <Button variant="secondary" icon="save" state="is-hover">{SHORT_SAVE}</Button> },
        { label: "Pressed (saved)", element: <Button variant="secondary" icon="save-filled" pressed>{ds("saved")}</Button> },
        { label: "Disabled", element: <Button variant="secondary" disabled>{ds("clearAll")}</Button> },
      ]}
      note={`${quoteAll([ds("save"), SHORT_SAVE, ds("saved")])} show the secondary button's states: no item stands behind them, so here they do nothing.`}
    />
  );
}

function GhostRow(): ReactElement {
  const ds = useTranslations("ds");
  const sentence = (
    <p className="ad-body">
      {SENTENCE.before}
      <InlineLink href="#">{SENTENCE.link}</InlineLink>
      {SENTENCE.after}
    </p>
  );
  const counted = `${ds("shortlist")}, 3`;
  return (
    <Row
      title="Ghost, links and icon buttons"
      cells={[
        { label: "Ghost", element: <Button variant="ghost" icon="download">{ds("download")}</Button> },
        { label: "Arrow link", element: <ArrowLink href="#">{ds("allProducts")}</ArrowLink> },
        { label: "Inline link", element: sentence },
        { label: "Icon 44×44", element: <IconButton icon="search" label={ds("search")} /> },
        { label: "Icon hover", element: <IconButton icon="menu" label={ds("menu")} state="is-hover" /> },
        { label: "Icon with count", element: <IconButton icon="save" label={counted} count={3} /> },
      ]}
      note={`${quoteAll([ds("download"), ds("search"), ds("menu"), counted])} show the ghost and icon buttons: no file or drawer stands behind them, so here they do nothing.`}
    />
  );
}

export function ButtonPreview({ locale }: PreviewPageProps): ReactElement {
  return (
    <PreviewMain name="button" locale={locale}>
      <PrimaryRow />
      <SecondaryRow />
      <GhostRow />
      <InkRow />
    </PreviewMain>
  );
}
