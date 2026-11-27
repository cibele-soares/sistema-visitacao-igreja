import { Pagina } from '@/componentes/Pagina';

function Bloco({ titulo, children }: { titulo: string; children: string }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-secao">{titulo}</h2>
      <p className="text-corpo">{children}</p>
    </section>
  );
}

const AVISO_MODELO = 'Texto modelo para o protótipo. Antes de publicar, a igreja deve revisar com quem cuida da parte jurídica.';

export function Termos() {
  return (
    <Pagina titulo="Termos de uso" voltarPara="/">
      <p className="text-apoio text-secundario">{AVISO_MODELO}</p>
      <Bloco titulo="Para que serve este site">
        O Porta Aberta organiza as visitas da Ação de Visitação da Igreja: receber doações, indicações de famílias, pedidos de voluntários e dúvidas, e ajudar os grupos a registrar cada visita.
      </Bloco>
      <Bloco titulo="O que esperamos de você">
        Que as informações enviadas sejam verdadeiras e que você só indique uma família com o consentimento dela ou de alguém próximo.
      </Bloco>
      <Bloco titulo="Acesso dos voluntários e responsáveis">
        O código de acesso é pessoal. Não passe o seu código para outra pessoa. Se perder, peça um novo ao líder do grupo.
      </Bloco>
      <Bloco titulo="Doações">
        As doações por PIX vão direto para a conta da igreja informada na página de doação. O site não guarda dados bancários de ninguém.
      </Bloco>
    </Pagina>
  );
}

export function Privacidade() {
  return (
    <Pagina titulo="Política de privacidade" voltarPara="/">
      <p className="text-apoio text-secundario">{AVISO_MODELO}</p>
      <Bloco titulo="Quais dados pedimos">
        Nome, telefone e endereço de quem é indicado para receber visita. Nome, telefone, idade e disponibilidade de quem quer ser voluntário.
      </Bloco>
      <Bloco titulo="Para que usamos">
        Só para combinar e registrar as visitas. Não vendemos, não emprestamos e não usamos os dados para propaganda.
      </Bloco>
      <Bloco titulo="Quem vê">
        Os responsáveis da igreja veem todos os dados. Cada voluntário vê apenas as famílias que o grupo dele vai visitar.
      </Bloco>
      <Bloco titulo="Seus direitos">
        Pela Lei Geral de Proteção de Dados (LGPD), você pode pedir para ver, corrigir ou apagar os seus dados. Basta mandar uma mensagem pela página de dúvidas.
      </Bloco>
    </Pagina>
  );
}
