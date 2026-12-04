import { Outlet } from 'react-router-dom';
import { TopoSite } from '@/componentes/TopoSite';

export function LayoutSite({ variante }: { variante: 'formulario' | 'pagina' }) {
  return (
    <>
      <TopoSite variante={variante} />
      <Outlet />
    </>
  );
}
