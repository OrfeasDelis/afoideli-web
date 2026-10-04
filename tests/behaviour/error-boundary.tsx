// An error boundary for the client tests: it shows the message of an error its children throw, while rendering or in
// an effect, as an error boundary of a page would catch it, so that a test can read what a component refuses. React
// logs each error it catches with console.error; a test that expects one silences it. No colour or font literal
// appears here: npm run verify scans tests too.
import { Component, type ReactNode } from "react";

/** Shows the message of an error its children throw, as an error boundary of a page would catch it. */
export class Boundary extends Component<{ readonly children: ReactNode }, { readonly message: string | null }> {
  state = { message: null };

  static getDerivedStateFromError(error: unknown): { readonly message: string } {
    return { message: error instanceof Error ? error.message : String(error) };
  }

  render(): ReactNode {
    return this.state.message === null ? this.props.children : <p role="alert">{this.state.message}</p>;
  }
}
