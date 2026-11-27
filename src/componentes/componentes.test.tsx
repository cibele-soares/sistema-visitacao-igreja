import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { House } from '@/componentes/icones';
import { useState } from 'react';
import { BotaoEscolha } from './BotaoEscolha';
import { BotaoPrincipal } from './BotaoPrincipal';
import { Campo } from './Campo';
import { Contador } from './Contador';
import { ListaPerguntas } from './ListaPerguntas';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './movimento/Accordion';
import { AnimatedNumber } from './movimento/AnimatedNumber';
import { EtiquetaStatus } from './Etiqueta';
import { Passos } from './Passos';
import { TecladoCodigo } from './TecladoCodigo';
import { useConfirmar } from './Confirmar';
import { Gaveta } from './Gaveta';
import { Tabela } from './Tabela';
import { TelaSucesso } from './TelaSucesso';
import { responderGaveta } from '@/test/utils';

describe('BotaoPrincipal', () => {
  it('vira link quando recebe para', () => {
    render(<MemoryRouter><BotaoPrincipal para="/x" icone={House}>Ir</BotaoPrincipal></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'Ir' })).toHaveAttribute('href', '/x');
  });
  it('é botão type=button por padrão e chama onClick', async () => {
    const aoClicar = vi.fn();
    render(<BotaoPrincipal onClick={aoClicar}>Salvar</BotaoPrincipal>);
    const botao = screen.getByRole('button', { name: 'Salvar' });
    expect(botao).toHaveAttribute('type', 'button');
    await userEvent.click(botao);
    expect(aoClicar).toHaveBeenCalledTimes(1);
  });
});

describe('BotaoEscolha', () => {
  it('expõe aria-pressed conforme selecionado', () => {
    const { rerender } = render(<BotaoEscolha rotulo="Sim" selecionado={false} onClick={() => {}} />);
    expect(screen.getByRole('button', { name: /Sim/ })).toHaveAttribute('aria-pressed', 'false');
    rerender(<BotaoEscolha rotulo="Sim" selecionado onClick={() => {}} />);
    expect(screen.getByRole('button', { name: /Sim/ })).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('Campo', () => {
  it('liga rótulo, exemplo e erro ao input', () => {
    render(<Campo id="nome" rotulo="Nome" exemplo="Exemplo: Maria" erro="Falta o nome." />);
    const input = screen.getByLabelText('Nome');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Exemplo: Maria Falta o nome.');
    expect(screen.getByRole('alert')).toHaveTextContent('Falta o nome.');
  });
  it('sem erro não marca aria-invalid', () => {
    render(<Campo id="nome" rotulo="Nome" />);
    expect(screen.getByLabelText('Nome')).not.toHaveAttribute('aria-invalid');
  });
});

describe('TecladoCodigo', () => {
  function Envolto({ aoCompletar }: { aoCompletar: (v: string) => void }) {
    const [valor, setValor] = useState('');
    const aoMudar = (v: string) => { setValor(v); if (v.length === 6) aoCompletar(v); };
    return <TecladoCodigo valor={valor} aoMudar={aoMudar} />;
  }
  it('monta o código tecla a tecla e avisa ao completar', async () => {
    const aoCompletar = vi.fn();
    render(<Envolto aoCompletar={aoCompletar} />);
    for (const d of ['1', '2', '3', '4', '5', '6']) await userEvent.click(screen.getByRole('button', { name: d }));
    expect(aoCompletar).toHaveBeenCalledWith('123456');
  });
  it('Apagar remove o último número', async () => {
    const aoCompletar = vi.fn();
    render(<Envolto aoCompletar={aoCompletar} />);
    await userEvent.click(screen.getByRole('button', { name: '1' }));
    await userEvent.click(screen.getByRole('button', { name: '2' }));
    await userEvent.click(screen.getByRole('button', { name: 'Apagar' }));
    expect(screen.getByText('1 de 6 números digitados')).toBeInTheDocument();
  });
});

describe('EtiquetaStatus', () => {
  it('mostra palavra para cada status', () => {
    const { rerender } = render(<EtiquetaStatus status="falta" />);
    expect(screen.getByText('Falta')).toBeInTheDocument();
    rerender(<EtiquetaStatus status="feita" />);
    expect(screen.getByText('Feita')).toBeInTheDocument();
    rerender(<EtiquetaStatus status="nao_feita" />);
    expect(screen.getByText('Não feita')).toBeInTheDocument();
  });
});

describe('Passos', () => {
  it('é uma barra de progresso rotulada', () => {
    render(<Passos atual={2} total={4} />);
    const barra = screen.getByRole('progressbar', { name: 'Passo 2 de 4' });
    expect(barra).toHaveAttribute('aria-valuenow', '2');
  });
  it('sem total mostra só o número do passo', () => {
    render(<Passos atual={1} />);
    expect(screen.getByRole('progressbar', { name: 'Passo 1' })).not.toHaveAttribute('aria-valuemax');
  });
});

describe('Confirmar', () => {
  function Tela({ aoRemover }: { aoRemover: () => void }) {
    const { pedir, elemento } = useConfirmar();
    return (
      <>
        <button type="button" onClick={() => pedir({ titulo: 'Remover a visita de Dona Maria?', texto: 'A visita sai da lista.', rotuloAcao: 'Remover visita', aoConfirmar: aoRemover })}>
          Remover
        </button>
        {elemento}
      </>
    );
  }
  it('pergunta antes e só faz a ação depois de confirmar', async () => {
    const aoRemover = vi.fn();
    render(<Tela aoRemover={aoRemover} />);
    await userEvent.click(screen.getByRole('button', { name: 'Remover' }));
    const gaveta = await screen.findByRole('dialog', { name: 'Remover a visita de Dona Maria?' });
    expect(within(gaveta).getByText('A visita sai da lista.')).toBeInTheDocument();
    expect(aoRemover).not.toHaveBeenCalled();
    await responderGaveta('Remover visita');
    expect(aoRemover).toHaveBeenCalledTimes(1);
  });
  it('Cancelar não faz nada e devolve o foco ao botão que abriu', async () => {
    const aoRemover = vi.fn();
    render(<Tela aoRemover={aoRemover} />);
    const botao = screen.getByRole('button', { name: 'Remover' });
    await userEvent.click(botao);
    await responderGaveta('Cancelar');
    expect(aoRemover).not.toHaveBeenCalled();
    await waitFor(() => expect(botao).toHaveFocus());
  });
});

describe('Gaveta', () => {
  it('tem o botão Fechar no topo', async () => {
    function Tela() {
      const [aberta, setAberta] = useState(false);
      return (
        <Gaveta titulo="Teste" aberta={aberta} aoMudar={setAberta} gatilho={<button type="button">Abrir</button>}>
          <p>Conteúdo</p>
        </Gaveta>
      );
    }
    render(<Tela />);
    await userEvent.click(screen.getByRole('button', { name: 'Abrir' }));
    expect(await screen.findByText('Conteúdo')).toBeInTheDocument();
    await responderGaveta('Fechar');
    expect(screen.queryByText('Conteúdo')).not.toBeInTheDocument();
  });
});

describe('TelaSucesso', () => {
  it('diz o que acontece agora e oferece o próximo passo', async () => {
    const aoClicar = vi.fn();
    render(
      <MemoryRouter>
        <TelaSucesso titulo="Pronto" texto="Recebemos." agora="Vamos ligar para (19) 99999-1234." rotuloBotao="Voltar ao início" para="/" segundo={{ rotulo: 'Indicar outra família', aoClicar }} />
      </MemoryRouter>,
    );
    expect(screen.getByText('Vamos ligar para (19) 99999-1234.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar ao início' })).toHaveAttribute('href', '/');
    await userEvent.click(screen.getByRole('button', { name: 'Indicar outra família' }));
    expect(aoClicar).toHaveBeenCalledTimes(1);
  });
});


describe('Contador', () => {
  function Envolto() {
    const [valor, setValor] = useState(1);
    return <Contador id="q" rotulo="Quantidade" valor={valor} aoMudar={setValor} />;
  }
  it('não desce abaixo de 1 e sobe com Mais', async () => {
    render(<Envolto />);
    await userEvent.click(screen.getByRole('button', { name: 'Menos' }));
    expect(screen.getByLabelText('Quantidade')).toHaveValue(1);
    await userEvent.click(screen.getByRole('button', { name: 'Mais' }));
    await userEvent.click(screen.getByRole('button', { name: 'Mais' }));
    expect(screen.getByLabelText('Quantidade')).toHaveValue(3);
  });
});

describe('ListaPerguntas', () => {
  const perguntas = [{ p: 'Quanto custa?', r: 'Nada.' }, { p: 'Quem pode receber?', r: 'Qualquer família.' }];
  it('abre uma resposta por vez', async () => {
    render(<ListaPerguntas perguntas={perguntas} />);
    const custa = screen.getByRole('button', { name: 'Quanto custa?' });
    expect(custa).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(custa);
    expect(custa).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Nada.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Quem pode receber?' }));
    expect(screen.queryByText('Nada.')).not.toBeInTheDocument();
    expect(screen.getByText('Qualquer família.')).toBeInTheDocument();
  });
});

describe('AnimatedNumber', () => {
  it('mostra o valor', () => {
    render(<AnimatedNumber value={5} />);
    expect(screen.getByText('5')).toBeInTheDocument();
  });
});

describe('Accordion', () => {
  it('aria-controls só aponta para o painel quando ele está aberto', async () => {
    const user = userEvent.setup();
    render(
      <Accordion>
        <AccordionItem value="a">
          <AccordionTrigger>Pergunta</AccordionTrigger>
          <AccordionContent>Resposta</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    const gatilho = screen.getByRole('button', { name: 'Pergunta' });
    expect(gatilho).not.toHaveAttribute('aria-controls');
    await user.click(gatilho);
    const painel = screen.getByRole('region', { name: 'Pergunta' });
    expect(gatilho).toHaveAttribute('aria-controls', painel.id);
  });
});

describe('Tabela', () => {
  it('coluna secundária fica em Ver mais no celular', async () => {
    render(
      <Tabela
        legenda="Pessoas"
        linhas={[{ id: '1', nome: 'Ana', obs: 'Gosta de café' }]}
        chave={(p) => p.id}
        colunas={[{ titulo: 'Nome', celula: (p) => p.nome }, { titulo: 'Observação', celula: (p) => p.obs, secundaria: true }]}
      />,
    );
    const celula = screen.getByRole('cell', { name: /Gosta de café/ });
    expect(celula).toHaveClass('hidden');
    await userEvent.click(screen.getByRole('button', { name: 'Ver mais' }));
    expect(celula).not.toHaveClass('hidden');
    expect(screen.getByRole('button', { name: 'Ver menos' })).toHaveAttribute('aria-expanded', 'true');
  });
});
