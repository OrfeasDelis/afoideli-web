// Home's «Τι κάνουμε» (section.home-services of the design's Home page): four numbered items. The copy is the design's, in Greek:
// a draft for the client. Nothing here is a fact about the business beyond what the client's brief states of its role.
import type { ReactElement } from "react";

const SERVICES = [
  { title: "Επιλογή υλικών", line: "Χρήση, ατμόσφαιρα, προϋπολογισμός, τεχνική απαίτηση." },
  { title: "Δείγματα και σύγκριση", line: "Χρώμα, κλίμακα και φινίρισμα σε πραγματικό φως." },
  { title: "Υποστήριξη προδιαγραφών", line: "Διαστάσεις, κωδικοί και συμβατά στοιχεία." },
  { title: "Συντονισμός έργου", line: "Παραγγελία και παράδοση μαζί με την ομάδα του έργου." },
] as const;

export function ServicesSection(): ReactElement {
  return (
    <section className="home-services rule fb-home-services" aria-labelledby="home-services-title">
      <div className="shell fb-home-services__grid">
        <div>
          <p className="kicker">Τι κάνουμε</p>
          <h2 id="home-services-title">Από την αναζήτηση στην προδιαγραφή.</h2>
        </div>
        <div className="fb-home-services__items">
          {SERVICES.map((service, index) => (
            <article key={service.title}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h3>{service.title}</h3>
                <p>{service.line}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
