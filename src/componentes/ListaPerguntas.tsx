import { CaretDown } from '@/componentes/icones';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './movimento/Accordion';

export function ListaPerguntas({ perguntas }: { perguntas: { p: string; r: string }[] }) {
  return (
    <Accordion className="flex flex-col gap-3">
      {perguntas.map(({ p, r }) => (
        <AccordionItem key={p} value={p} className="rounded-cartao border-2 border-borda bg-cartao">
          <AccordionTrigger className="flex min-h-toque w-full items-center justify-between gap-3 px-4 py-3 text-left text-titulo">
            {p}
            <CaretDown className="h-6 w-6 shrink-0 group-data-[aberto]:rotate-180" aria-hidden="true" />
          </AccordionTrigger>
          <AccordionContent>
            <p className="px-4 pb-4 text-corpo text-secundario">{r}</p>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
