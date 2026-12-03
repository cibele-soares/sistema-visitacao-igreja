import { CalendarBlank, ClipboardText, House, MapPin, Notebook, Package, Question, UserCircle, Users, UsersThree, type Icon } from '@/componentes/icones';
import type { Papeis } from '@/dados/papeis';

export interface ItemMenu {
  rotulo: string;
  icone: Icon;
  para: string;
  fim?: boolean;
  ativoEm?: string[];
}

export function itensDoMenu(p: Papeis): ItemMenu[] {
  if (p.responsavel) {
    return [
      { rotulo: 'Início', icone: House, para: '/app', fim: true },
      { rotulo: 'Visitas', icone: CalendarBlank, para: '/app/visitas' },
      { rotulo: 'Pedidos', icone: ClipboardText, para: '/app/pedidos' },
      { rotulo: 'Registros', icone: Notebook, para: '/app/registros' },
      { rotulo: 'Pessoas', icone: UsersThree, para: '/app/familias', ativoEm: ['/app/familias', '/app/voluntarios', '/app/grupos'] },
      { rotulo: 'Estoque', icone: Package, para: '/app/alimentos', ativoEm: ['/app/alimentos', '/app/cestas'] },
      { rotulo: 'Dúvidas', icone: Question, para: '/app/duvidas' },
      { rotulo: 'Perfil', icone: UserCircle, para: '/app/perfil' },
    ];
  }
  return [
    { rotulo: 'Início', icone: House, para: '/app', fim: true },
    { rotulo: 'Visitas', icone: MapPin, para: '/app/visitas' },
    { rotulo: 'Grupo', icone: Users, para: '/app/grupo' },
    ...(p.alimentos ? [{ rotulo: 'Alimentos', icone: Package, para: '/app/alimentos' }] : []),
    { rotulo: 'Perfil', icone: UserCircle, para: '/app/perfil' },
  ];
}

export function itemAtivo(item: ItemMenu, caminho: string): boolean {
  if (item.fim) return caminho === item.para;
  return (item.ativoEm ?? [item.para]).some((p) => caminho === p || caminho.startsWith(`${p}/`));
}
