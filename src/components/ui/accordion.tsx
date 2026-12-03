import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

// Panel como `.app-panel` (borde claro de 1.5 px, esquinas irregulares, sombra desplazada).
// Los `data-slot` permiten ajustar cada parte desde el CSS de quien lo usa (FAQ del landing).
export function Accordion({ children }: { children: ReactNode }) {
  return (
    <div
      data-slot="accordion"
      className="overflow-hidden rounded-[var(--app-radius-lg)] border-[1.5px] border-border-strong bg-card shadow-[var(--app-shadow-md)]"
    >
      {children}
    </div>
  );
}
export function AccordionItem({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details
      data-slot="accordion-item"
      className="group border-b border-border transition-colors hover:bg-secondary last:border-0"
    >
      <summary
        data-slot="accordion-trigger"
        className="flex cursor-pointer list-none items-center justify-between gap-5 px-6 py-5 font-bold marker:content-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
      >
        {title}
        <ChevronDown
          size={18}
          aria-hidden="true"
          className="shrink-0 text-accent transition-transform group-open:rotate-180"
        />
      </summary>
      <p
        data-slot="accordion-content"
        className="px-6 pb-5 pr-14 text-sm leading-6 text-muted-foreground"
      >
        {children}
      </p>
    </details>
  );
}
