import { formatarTelefone } from '@/util/telefone';
import { Campo } from './Campo';

interface Props {
  id: string;
  rotulo: string;
  valor: string;
  aoMudar: (valor: string) => void;
  erro?: string;
}

export function CampoTelefone({ id, rotulo, valor, aoMudar, erro }: Props) {
  return (
    <Campo
      id={id}
      rotulo={rotulo}
      type="tel"
      inputMode="numeric"
      autoComplete="tel"
      maxLength={15}
      value={valor}
      onChange={(evento) => aoMudar(formatarTelefone(evento.target.value))}
      exemplo="Com DDD. Exemplo: (19) 99999-1234"
      erro={erro}
    />
  );
}
