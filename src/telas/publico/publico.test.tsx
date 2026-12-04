import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { enviarDuvida, indicarFamilia, solicitarVoluntariado } from '@/lib/pedidos-publicos';
import { renderRota, sessaoPronta } from '@/test/render';

vi.mock('@/lib/pedidos-publicos', () => ({
  indicarFamilia: vi.fn().mockResolvedValue(undefined),
  solicitarVoluntariado: vi.fn().mockResolvedValue(undefined),
  enviarDuvida: vi.fn().mockResolvedValue(undefined),
}));

beforeEach(() => {
  vi.mocked(indicarFamilia).mockClear();
  vi.mocked(solicitarVoluntariado).mockClear();
  vi.mocked(enviarDuvida).mockClear();
});

const ERRO_ENVIO = 'Não foi possível enviar. Confira a internet e tente de novo.';
const continuar = () => userEvent.click(screen.getByRole('button', { name: 'Continuar' }));

async function ateConfirmarIndicacao(extra?: () => Promise<void>) {
  await userEvent.type(screen.getByLabelText('Nome'), 'Dona Rosa');
  await continuar();
  await userEvent.type(screen.getByLabelText('Telefone'), '19999991234');
  await continuar();
  await userEvent.type(screen.getByLabelText('Endereço'), 'Rua X, 1');
  await continuar();
  await userEvent.click(screen.getByRole('button', { name: /Alimento/ }));
  await continuar();
  await extra?.();
}

async function ateConfirmarVoluntario() {
  await userEvent.type(screen.getByLabelText('Seu nome'), 'Zé Carlos');
  await continuar();
  await userEvent.type(screen.getByLabelText('Telefone'), '19999991234');
  await continuar();
  await userEvent.type(screen.getByLabelText('Idade'), '40');
  await continuar();
  await userEvent.click(screen.getByRole('button', { name: /Ainda não sei/ }));
  await continuar();
  await userEvent.click(screen.getByRole('button', { name: /Sábado/ }));
  await continuar();
  await userEvent.click(screen.getByRole('button', { name: /^Sim/ }));
  await continuar();
}

describe('Indicar família', () => {
  it('Enter no teclado avança e o foco vai para o campo do passo seguinte', async () => {
    renderRota('/indicar');
    await waitFor(() => expect(screen.getByLabelText('Nome')).toHaveFocus());
    await userEvent.type(screen.getByLabelText('Nome'), 'Dona Rosa{Enter}');
    expect(screen.getByRole('progressbar', { name: 'Passo 2 de 5' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('Telefone')).toHaveFocus());
  });

  it('não avança sem nome e mostra erro ao lado do campo', async () => {
    renderRota('/indicar');
    await continuar();
    expect(screen.getByRole('alert')).toHaveTextContent('Escreva o nome completo, com pelo menos 2 letras.');
    expect(screen.getByRole('progressbar', { name: 'Passo 1 de 5' })).toBeInTheDocument();
  });

  it('telefone incompleto não avança', async () => {
    renderRota('/indicar');
    await userEvent.type(screen.getByLabelText('Nome'), 'Dona Rosa');
    await continuar();
    await userEvent.type(screen.getByLabelText('Telefone'), '199999');
    await continuar();
    expect(screen.getByRole('alert')).toHaveTextContent('Telefone incompleto. Digite o DDD e o número.');
    expect(screen.getByRole('progressbar', { name: 'Passo 2 de 5' })).toBeInTheDocument();
  });

  it('completa os passos, confirma e mostra sucesso', async () => {
    renderRota('/indicar');
    await userEvent.type(screen.getByLabelText('Nome'), 'Dona Rosa');
    await continuar();
    await userEvent.type(screen.getByLabelText('Telefone'), '19999991234');
    await continuar();
    await userEvent.type(screen.getByLabelText('Endereço'), 'Rua X, 1');
    await continuar();
    await userEvent.click(screen.getByRole('button', { name: /Alimento/ }));
    await continuar();
    expect(screen.getByText('Dona Rosa')).toBeInTheDocument();
    expect(screen.getByText('(19) 99999-1234')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Enviar indicação' }));
    expect(screen.getByRole('heading', { name: 'Recebemos a indicação' })).toBeInTheDocument();
    expect(screen.getByText('Vamos ligar para (19) 99999-1234.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Indicar outra família' }));
    expect(screen.getByRole('progressbar', { name: 'Passo 1 de 5' })).toBeInTheDocument();
    expect(screen.getByLabelText('Nome')).toHaveValue('');
  });

  it('Outro pede Qual?, e a confirmação pergunta se a família sabe', async () => {
    renderRota('/indicar');
    expect(screen.getByRole('heading', { level: 1, name: 'Indicar uma família' })).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Nome'), 'Dona Rosa');
    await continuar();
    await userEvent.type(screen.getByLabelText('Telefone'), '19999991234');
    await continuar();
    expect(screen.getByText('Rua, número, bairro e cidade')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Endereço'), 'Rua X, 1');
    await continuar();
    expect(screen.getByText('Pode marcar mais de um')).toBeInTheDocument();
    expect(screen.queryByLabelText('Qual?')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Outro/ }));
    await userEvent.type(screen.getByLabelText('Qual?'), 'Remédio');
    await continuar();
    expect(screen.getByText('Outro: Remédio')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'A família sabe desta indicação?' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Ainda não/ }));
    expect(screen.getByRole('status')).toHaveTextContent('Tudo bem. A equipe explica tudo quando ligar.');
  });
});

describe('Quero ser voluntário', () => {
  it('passa por todos os passos até o sucesso, com dias e carro separados', async () => {
    renderRota('/ser-voluntario');
    await userEvent.type(screen.getByLabelText('Seu nome'), 'Zé Carlos');
    await continuar();
    await userEvent.type(screen.getByLabelText('Telefone'), '19999991234');
    await continuar();
    await userEvent.type(screen.getByLabelText('Idade'), '40');
    await continuar();
    expect(screen.getByText('Escolha uma')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Vale Verde/ }));
    await continuar();
    expect(screen.getByRole('progressbar', { name: 'Passo 5 de 7' })).toBeInTheDocument();
    expect(screen.getByText('Pode marcar mais de um')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Sábado/ }));
    await continuar();
    expect(screen.getByRole('progressbar', { name: 'Passo 6 de 7' })).toBeInTheDocument();
    expect(screen.getByText('Escolha uma')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^Sim/ }));
    await continuar();
    await userEvent.click(screen.getByRole('button', { name: 'Enviar pedido' }));
    expect(screen.getByRole('heading', { name: 'Pedido enviado' })).toBeInTheDocument();
    expect(screen.getByText('Um responsável liga para você em até uma semana.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Doar por PIX' })).toHaveAttribute('href', '/doar');
  });
  it('idade abre o teclado de números, sem setinhas', async () => {
    renderRota('/ser-voluntario');
    await userEvent.type(screen.getByLabelText('Seu nome'), 'Zé');
    await continuar();
    await userEvent.type(screen.getByLabelText('Telefone'), '19999991234');
    await continuar();
    const idade = screen.getByLabelText('Idade');
    expect(idade).toHaveAttribute('inputmode', 'numeric');
    expect(idade).not.toHaveAttribute('type', 'number');
  });
  it('casa de oração aceita Ainda não sei', async () => {
    renderRota('/ser-voluntario');
    await userEvent.type(screen.getByLabelText('Seu nome'), 'Zé');
    await continuar();
    await userEvent.type(screen.getByLabelText('Telefone'), '19999991234');
    await continuar();
    await userEvent.type(screen.getByLabelText('Idade'), '40');
    await continuar();
    await userEvent.click(screen.getByRole('button', { name: /Ainda não sei/ }));
    await continuar();
    expect(screen.getByRole('progressbar', { name: 'Passo 5 de 7' })).toBeInTheDocument();
  });
  it('idade fora do intervalo não avança', async () => {
    renderRota('/ser-voluntario');
    await userEvent.type(screen.getByLabelText('Seu nome'), 'Zé');
    await continuar();
    await userEvent.type(screen.getByLabelText('Telefone'), '19999991234');
    await continuar();
    await userEvent.type(screen.getByLabelText('Idade'), '150');
    await continuar();
    expect(screen.getByRole('alert')).toHaveTextContent('Digite uma idade entre 14 e 110.');
  });
});

describe('Doar e dúvidas', () => {
  it('em /doar o primeiro botão é Copiar chave PIX e o QR Code fica em Ver QR Code', async () => {
    renderRota('/doar');
    await screen.findByAltText('QR Code do PIX da igreja');
    expect(within(screen.getByRole('main')).getAllByRole('button')[0]).toHaveAccessibleName('Copiar chave PIX');
    const verQr = screen.getByRole('button', { name: 'Ver QR Code' });
    expect(verQr).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(verQr);
    expect(verQr).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Depois de pagar, pode fechar esta página. Obrigado!')).toBeInTheDocument();
  });
  it('se copiar falhar, o código aparece na tela para copiar à mão', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn().mockRejectedValue(new Error('bloqueado')) }, configurable: true, writable: true });
    renderRota('/doar');
    await screen.findByAltText('QR Code do PIX da igreja');
    fireEvent.click(screen.getByRole('button', { name: 'Copiar chave PIX' }));
    expect(await screen.findByLabelText('Código para copiar')).toHaveValue('9b51e26d-b7d0-49b4-9893-200a792413b0');
  });
  it('copiar chave PIX avisa que copiou', async () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
    renderRota('/doar');
    await screen.findByAltText('QR Code do PIX da igreja');
    await userEvent.click(screen.getByRole('button', { name: 'Copiar chave PIX' }));
    expect(await screen.findByText('Chave PIX copiada. Agora cole no app do banco.')).toBeInTheDocument();
  });
  it('dúvida exige telefone e mensagem', async () => {
    renderRota('/duvidas');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar pergunta' }));
    expect(screen.getByText('Telefone incompleto. Digite o DDD e o número.')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Seu nome'), 'Ana');
    await userEvent.type(screen.getByLabelText('Telefone'), '19999991234');
    await userEvent.type(screen.getByLabelText('Sua pergunta'), 'Posso doar roupas?');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar pergunta' }));
    expect(await screen.findByRole('heading', { name: 'Pergunta enviada' })).toBeInTheDocument();
    expect(screen.getByText('Vamos responder pelo telefone (19) 99999-1234.')).toBeInTheDocument();
  });
});

describe('Gravação no Supabase', () => {
  it('indicação enviada chama indicarFamilia com a situação e se a família sabe', async () => {
    renderRota('/indicar');
    await ateConfirmarIndicacao(async () => {
      await userEvent.click(screen.getByRole('button', { name: /^Sim/ }));
    });
    await userEvent.click(screen.getByRole('button', { name: 'Enviar indicação' }));
    expect(await screen.findByRole('heading', { name: 'Recebemos a indicação' })).toBeInTheDocument();
    expect(indicarFamilia).toHaveBeenCalledWith({
      nome: 'Dona Rosa', telefone: '(19) 99999-1234', endereco: 'Rua X, 1', observacoes: 'Alimento. Família já sabe da indicação: sim',
    });
  });

  it('sem resposta sobre a família, observacoes não ganha acréscimo', async () => {
    renderRota('/indicar');
    await ateConfirmarIndicacao();
    await userEvent.click(screen.getByRole('button', { name: 'Enviar indicação' }));
    await screen.findByRole('heading', { name: 'Recebemos a indicação' });
    expect(vi.mocked(indicarFamilia).mock.calls[0][0].observacoes).toBe('Alimento');
  });

  it('falha de rede mantém a confirmação e avisa', async () => {
    vi.mocked(indicarFamilia).mockRejectedValueOnce(new Error('rede'));
    renderRota('/indicar');
    await ateConfirmarIndicacao();
    await userEvent.click(screen.getByRole('button', { name: 'Enviar indicação' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(ERRO_ENVIO);
    expect(screen.getByText('Dona Rosa')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Enviar indicação' }));
    expect(await screen.findByRole('heading', { name: 'Recebemos a indicação' })).toBeInTheDocument();
    expect(indicarFamilia).toHaveBeenCalledTimes(2);
  });

  it('detalhe terminado em ponto não duplica o ponto em observacoes', async () => {
    renderRota('/indicar');
    await ateConfirmarIndicacao(async () => {
      await userEvent.click(screen.getByRole('button', { name: /^Sim/ }));
    });
    await userEvent.click(screen.getByRole('button', { name: 'Voltar e mudar' }));
    await userEvent.type(screen.getByLabelText('Quer contar mais alguma coisa?'), 'precisa.');
    await continuar();
    await userEvent.click(screen.getByRole('button', { name: 'Enviar indicação' }));
    await screen.findByRole('heading', { name: 'Recebemos a indicação' });
    expect(vi.mocked(indicarFamilia).mock.calls[0][0].observacoes).toBe('Alimento, precisa. Família já sabe da indicação: sim');
  });

  it('Voltar e mudar apaga o erro de envio antigo', async () => {
    vi.mocked(indicarFamilia).mockRejectedValueOnce(new Error('rede'));
    renderRota('/indicar');
    await ateConfirmarIndicacao();
    await userEvent.click(screen.getByRole('button', { name: 'Enviar indicação' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(ERRO_ENVIO);
    await userEvent.click(screen.getByRole('button', { name: 'Voltar e mudar' }));
    await continuar();
    expect(screen.getByRole('button', { name: 'Enviar indicação' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('Voltar e mudar fica desligado enquanto envia', async () => {
    let terminar!: () => void;
    vi.mocked(indicarFamilia).mockImplementationOnce(() => new Promise<void>((r) => { terminar = r; }));
    renderRota('/indicar');
    await ateConfirmarIndicacao();
    await userEvent.click(screen.getByRole('button', { name: 'Enviar indicação' }));
    expect(screen.getByRole('button', { name: 'Voltar e mudar' })).toBeDisabled();
    terminar();
    expect(await screen.findByRole('heading', { name: 'Recebemos a indicação' })).toBeInTheDocument();
  });

  it('toque duplo envia uma vez só', async () => {
    let terminar!: () => void;
    vi.mocked(solicitarVoluntariado).mockImplementationOnce(() => new Promise<void>((r) => { terminar = r; }));
    renderRota('/ser-voluntario');
    await ateConfirmarVoluntario();
    await userEvent.dblClick(screen.getByRole('button', { name: 'Enviar pedido' }));
    expect(solicitarVoluntariado).toHaveBeenCalledTimes(1);
    const enviando = screen.getByRole('button', { name: 'Enviando…' });
    expect(enviando).toBeDisabled();
    expect(enviando).toHaveAttribute('aria-busy', 'true');
    terminar();
    expect(await screen.findByRole('heading', { name: 'Pedido enviado' })).toBeInTheDocument();
    expect(vi.mocked(solicitarVoluntariado).mock.calls[0][0]).toMatchObject({ casaOracao: 'Ainda não sei', disponibilidade: 'Sábado', idade: 40, possuiCarro: true });
  });

  it('nome com 1 letra não avança', async () => {
    renderRota('/indicar');
    await userEvent.type(screen.getByLabelText('Nome'), 'J');
    await continuar();
    expect(screen.getByRole('alert')).toHaveTextContent('Escreva o nome completo, com pelo menos 2 letras.');
  });

  it('pergunta curta não envia', async () => {
    renderRota('/duvidas');
    await userEvent.type(screen.getByLabelText('Seu nome'), 'Ana');
    await userEvent.type(screen.getByLabelText('Telefone'), '19999991234');
    await userEvent.type(screen.getByLabelText('Sua pergunta'), 'Oi');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar pergunta' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Escreva a sua pergunta, com pelo menos 3 letras.');
    expect(enviarDuvida).not.toHaveBeenCalled();
  });

  it('falha ao enviar dúvida avisa e mantém o que foi digitado', async () => {
    vi.mocked(enviarDuvida).mockRejectedValueOnce(new Error('rede'));
    renderRota('/duvidas');
    await userEvent.type(screen.getByLabelText('Seu nome'), 'Ana');
    await userEvent.type(screen.getByLabelText('Telefone'), '19999991234');
    await userEvent.type(screen.getByLabelText('Sua pergunta'), 'Posso doar roupas?');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar pergunta' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(ERRO_ENVIO);
    expect(screen.getByLabelText('Sua pergunta')).toHaveValue('Posso doar roupas?');
    expect(screen.getByRole('button', { name: 'Enviar pergunta' })).toBeEnabled();
  });

  it('dúvida com nome vazio é enviada com nome vazio', async () => {
    renderRota('/duvidas');
    await userEvent.type(screen.getByLabelText('Telefone'), '19999991234');
    await userEvent.type(screen.getByLabelText('Sua pergunta'), 'Posso doar roupas?');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar pergunta' }));
    expect(await screen.findByRole('heading', { name: 'Pergunta enviada' })).toBeInTheDocument();
    expect(enviarDuvida).toHaveBeenCalledWith({ nome: '', telefone: '(19) 99999-1234', mensagem: 'Posso doar roupas?' });
  });

  it('endereço com 2 letras não avança', async () => {
    renderRota('/indicar');
    await userEvent.type(screen.getByLabelText('Nome'), 'Dona Rosa');
    await continuar();
    await userEvent.type(screen.getByLabelText('Telefone'), '19999991234');
    await continuar();
    await userEvent.type(screen.getByLabelText('Endereço'), 'Ru');
    await continuar();
    expect(screen.getByRole('alert')).toHaveTextContent('Escreva a rua e o número.');
    expect(screen.getByRole('progressbar', { name: 'Passo 3 de 5' })).toBeInTheDocument();
  });

  it('voluntário com nome de 1 letra não avança', async () => {
    renderRota('/ser-voluntario');
    await userEvent.type(screen.getByLabelText('Seu nome'), 'J');
    await continuar();
    expect(screen.getByRole('alert')).toHaveTextContent('Escreva o nome completo, com pelo menos 2 letras.');
    expect(screen.getByRole('progressbar', { name: 'Passo 1 de 7' })).toBeInTheDocument();
  });

  it('os campos de indicação respeitam os limites do banco e observacoes cabe em 3000', async () => {
    renderRota('/indicar');
    expect(screen.getByLabelText('Nome')).toHaveAttribute('maxlength', '150');
    await userEvent.type(screen.getByLabelText('Nome'), 'Dona Rosa');
    await continuar();
    await userEvent.type(screen.getByLabelText('Telefone'), '19999991234');
    await continuar();
    expect(screen.getByLabelText('Endereço')).toHaveAttribute('maxlength', '500');
    await userEvent.type(screen.getByLabelText('Endereço'), 'Rua X, 1');
    await continuar();
    for (const n of [/Alimento/, /Visita e oração/, /Outro/]) await userEvent.click(screen.getByRole('button', { name: n }));
    const qual = screen.getByLabelText('Qual?');
    const detalhe = screen.getByLabelText('Quer contar mais alguma coisa?');
    expect(qual).toHaveAttribute('maxlength', '100');
    expect(detalhe).toHaveAttribute('maxlength', '2800');
    fireEvent.change(qual, { target: { value: 'x'.repeat(100) } });
    fireEvent.change(detalhe, { target: { value: 'y'.repeat(2800) } });
    await continuar();
    await userEvent.click(screen.getByRole('button', { name: /Ainda não/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Enviar indicação' }));
    await screen.findByRole('heading', { name: 'Recebemos a indicação' });
    expect(vi.mocked(indicarFamilia).mock.calls[0][0].observacoes.length).toBeLessThanOrEqual(3000);
  });

  it('telefone fixo é aceito', async () => {
    renderRota('/indicar');
    await userEvent.type(screen.getByLabelText('Nome'), 'Dona Rosa');
    await continuar();
    await userEvent.type(screen.getByLabelText('Telefone'), '1933334444');
    await continuar();
    expect(screen.getByRole('progressbar', { name: 'Passo 3 de 5' })).toBeInTheDocument();
  });

  it('/duvidas é a página pública', async () => {
    renderRota('/duvidas');
    await sessaoPronta();
    expect(screen.getByRole('heading', { level: 1, name: 'Dúvidas' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enviar pergunta' })).toBeInTheDocument();
  });
});
