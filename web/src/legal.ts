// Textos das páginas públicas exigidas pelas lojas (Google Play e App Store), em PT, ES e EN:
// política de privacidade, termos de uso, suporte e pedido de exclusão de conta.
// Ficam em minacionalidad.es/privacidad, /terminos, /soporte e /eliminar-cuenta (sem login).
// Parágrafo que começa com "- " vira item de lista. {email} vira o e-mail de contato.
// Texto preparado como base: recomendamos revisão por um advogado antes de tratar como definitivo.
import type { Lang } from './textos';

export const CONTATO = 'rodrigo@holanomad.com';
export const EMPRESA = {
  nome: '011 HOUSE OÜ',
  endereco: 'Tööstuse 75-71, 10416 Tallinn, Estonia',
  telefone: '+34 617 065 328',
};

export type PaginaLegal = 'privacidad' | 'terminos' | 'soporte' | 'eliminar';
export type Secao = { h: string; p: string[] };
export type Pagina = { titulo: string; intro: string; secoes: Secao[] };
type Textos = { ui: Record<string, string> } & Record<PaginaLegal, Pagina>;

/** Endereços aceitos para cada página (o primeiro é o oficial, que vai para as lojas). */
export const ROTAS: Record<PaginaLegal, string[]> = {
  privacidad: ['/privacidad', '/privacidade', '/privacy'],
  terminos: ['/terminos', '/termos', '/terms'],
  soporte: ['/soporte', '/suporte', '/support'],
  eliminar: ['/eliminar-cuenta', '/excluir-conta', '/delete-account'],
};
export function paginaDaRota(caminho: string): PaginaLegal | null {
  const c = caminho.replace(/\/+$/, '').toLowerCase() || '/';
  for (const [k, v] of Object.entries(ROTAS)) if (v.includes(c)) return k as PaginaLegal;
  return null;
}

export const LEGAL: Record<Lang, Textos> = {
  pt: {
    ui: {
      atualizado: 'Última atualização: 9 de dezembro de 2026',
      idioma: 'Idioma',
      navPriv: 'Privacidade',
      navTermos: 'Termos de uso',
      navSuporte: 'Suporte',
      navExcluir: 'Excluir conta',
      abrirApp: 'Abrir o Mi Nacionalidad',
      responsavel: 'Responsável',
      contato: 'Contato',
      telefone: 'Telefone',
      semVinculo: 'App independente, sem vínculo com o Instituto Cervantes.',
      formTitulo: 'Pedir a exclusão da conta',
      formEmail: 'E-mail da sua conta',
      formMotivo: 'Motivo (opcional)',
      formMotivoDica: 'Se quiser, conte por que está saindo. Isso nos ajuda a melhorar.',
      formEnviar: 'Pedir exclusão da conta',
      formEnviando: 'Enviando...',
      formOk: 'Pedido recebido. Vamos escrever para esse e-mail para confirmar e excluir a conta em até 30 dias.',
      formErroEmail: 'Confira o e-mail. Ele precisa ser igual ao da sua conta.',
      formErro: 'Não deu para enviar agora. Tente de novo em alguns minutos ou escreva para {email}.',
      formNovo: 'Fazer outro pedido',
    },
    privacidad: {
      titulo: 'Política de privacidade',
      intro: 'Esta política explica quais dados o Mi Nacionalidad (site minacionalidad.es e apps para iPhone e Android) guarda sobre você, para quê, com quem compartilha e como você pode ver, corrigir ou apagar esses dados. Seguimos o Regulamento Geral de Proteção de Dados da União Europeia (RGPD).',
      secoes: [
        { h: '1. Quem é o responsável pelos seus dados', p: [
          'O responsável pelo tratamento dos dados é a 011 HOUSE OÜ, empresa registrada na Estônia, com endereço em Tööstuse 75-71, 10416 Tallinn, Estonia. Telefone: +34 617 065 328. E-mail para qualquer assunto de privacidade: {email}.',
        ] },
        { h: '2. Quais dados guardamos', p: [
          '- Dados da conta: nome, e-mail e senha (guardada de forma cifrada, nunca em texto). Se você entra com Google ou Apple, recebemos deles o seu nome, e-mail e, no caso do Google, a foto do perfil.',
          '- Dados que você informa no app: nacionalidade, idioma do app, data da sua prova e meta de perguntas por dia.',
          '- Seu estudo: as respostas que você dá (certo ou errado, data e modo de estudo) e o resultado das provas de treino.',
          '- Pedido de ajuda, só se você mesmo enviar: nome, WhatsApp, e-mail, nacionalidade, tempo na Espanha, situação do DELE, sua nota e o seu consentimento.',
          '- Pedido de exclusão feito por esta página: e-mail, motivo (se você escrever) e data.',
          '- Dados técnicos que qualquer site recebe para funcionar, como endereço IP e tipo de navegador, nos registros dos nossos provedores.',
          'Não pedimos documentos, número de NIE, passaporte, dados bancários nem localização. Não usamos publicidade, não vendemos dados e não fazemos rastreamento entre sites e apps.',
        ] },
        { h: '3. Para que usamos e com qual base legal', p: [
          '- Criar e manter a sua conta, guardar o seu progresso, mostrar a sua evolução e os seus erros: execução do contrato de uso do app (art. 6.1.b do RGPD).',
          '- Encaminhar o seu pedido de ajuda com o processo de nacionalidade: o seu consentimento (art. 6.1.a), que você dá marcando a caixa no formulário e pode retirar quando quiser.',
          '- Manter o serviço seguro, evitar abuso e corrigir falhas: nosso interesse legítimo (art. 6.1.f).',
          '- Cumprir obrigações legais e atender pedidos de exclusão e de outros direitos: obrigação legal (art. 6.1.c).',
          'Não tomamos decisões automatizadas com efeitos jurídicos sobre você. A "nota de hoje" é só uma estimativa para o seu estudo.',
        ] },
        { h: '4. Pedido de ajuda com a nacionalidade', p: [
          'Se você pede ajuda dentro do app, enviamos os dados do formulário a uma assessoria parceira, especializada em nacionalidade espanhola, que pode falar com você por WhatsApp ou e-mail. Isso só acontece se você enviar o formulário e marcar o consentimento. A partir daí, a assessoria também trata esses dados para atender você. Para retirar o consentimento ou pedir que apaguemos esse pedido, escreva para {email}.',
        ] },
        { h: '5. Com quem compartilhamos', p: [
          'Usamos estes prestadores de serviço, que tratam os dados só para nos atender e sob contrato de proteção de dados:',
          '- Supabase: banco de dados e login. Os dados ficam em servidores na União Europeia (Paris, França).',
          '- Vercel: hospedagem do site.',
          '- Google: login com Google (se você escolher) e fontes de texto do site.',
          '- Apple: login com Apple no iPhone (se você escolher).',
          '- Google Play e App Store: distribuição dos apps, de acordo com as políticas de privacidade deles.',
          'Também compartilhamos dados quando a lei obriga, por exemplo a pedido de uma autoridade.',
        ] },
        { h: '6. Transferências para fora da União Europeia', p: [
          'Alguns prestadores (como Vercel e Google) são empresas dos Estados Unidos. Quando os dados saem da União Europeia, a transferência é protegida pelo Quadro de Privacidade de Dados UE-EUA ou pelas cláusulas contratuais-padrão aprovadas pela Comissão Europeia.',
        ] },
        { h: '7. Por quanto tempo guardamos', p: [
          '- Conta e progresso: enquanto você tiver conta. Quando você exclui a conta, apagamos esses dados na hora (no app) ou em até 30 dias (pedido por esta página).',
          '- Pedido de ajuda: até 2 anos depois do último contato, ou antes, se você pedir.',
          '- Registro do pedido de exclusão: até 3 anos, só para comprovar que atendemos o pedido.',
          '- Cópias de segurança dos prestadores são apagadas no ciclo normal deles, em até 30 dias.',
        ] },
        { h: '8. Cookies e armazenamento no aparelho', p: [
          'Não usamos cookies de publicidade nem de estatística. O site e os apps guardam no seu aparelho só o necessário para funcionar: a sessão de login, o idioma escolhido e preferências como "já vi o guia". Como são técnicos e necessários, não pedem consentimento. Você pode apagá-los limpando os dados do navegador ou do app.',
        ] },
        { h: '9. Seus direitos', p: [
          'Você pode pedir a qualquer momento: acesso aos seus dados, correção, exclusão, limitação do uso, portabilidade (receber uma cópia em formato comum) e oposição. Se o uso depende do seu consentimento, pode retirá-lo quando quiser, sem afetar o que já foi feito antes.',
          'Para exercer qualquer direito, escreva para {email} a partir do e-mail da sua conta. Respondemos em até um mês.',
          'Se achar que não atendemos bem o seu pedido, você pode reclamar à autoridade de proteção de dados: na Espanha, a Agencia Española de Protección de Datos (aepd.es); na Estônia, onde a empresa está registrada, a Andmekaitse Inspektsioon (aki.ee).',
        ] },
        { h: '10. Como excluir a sua conta', p: [
          'Dentro do app: Minha conta, depois Excluir minha conta. A exclusão é na hora. Sem acesso ao app, use a página minacionalidad.es/eliminar-cuenta.',
        ] },
        { h: '11. Menores de idade', p: [
          'O Mi Nacionalidad é feito para adultos que preparam a prova da nacionalidade. Não é dirigido a menores de 14 anos e não guardamos dados deles de propósito. Se souber de algum caso, escreva para {email} e apagamos.',
        ] },
        { h: '12. Segurança', p: [
          'As conexões são cifradas (HTTPS), as senhas são guardadas cifradas e cada pessoa só consegue ler os próprios dados. Só a equipe que administra o app acessa o painel, com login próprio.',
        ] },
        { h: '13. Mudanças nesta política', p: [
          'Se mudarmos algo importante, avisaremos no app ou por e-mail antes de a mudança valer. A data da última atualização fica no topo desta página.',
        ] },
      ],
    },
    terminos: {
      titulo: 'Termos de uso',
      intro: 'Estes termos valem para o site minacionalidad.es e para os apps Mi Nacionalidad para iPhone e Android. Ao criar uma conta, você concorda com eles.',
      secoes: [
        { h: '1. Quem oferece o serviço', p: [
          'O Mi Nacionalidad é oferecido pela 011 HOUSE OÜ, Tööstuse 75-71, 10416 Tallinn, Estonia. Contato: {email}.',
        ] },
        { h: '2. O que é o Mi Nacionalidad', p: [
          'É um app gratuito de estudo para a prova CCSE, exigida para a nacionalidade espanhola. Os textos das perguntas seguem o manual oficial da prova. As explicações e dicas são nossas.',
          'O Mi Nacionalidad é independente e não tem vínculo com o Instituto Cervantes nem com o Governo da Espanha. CCSE é citada só para descrever a prova. A inscrição e a prova oficial são feitas pelo Instituto Cervantes.',
          'Usar o app não garante aprovação na prova nem a concessão da nacionalidade. Podemos mudar, pausar ou encerrar funções do app a qualquer momento.',
        ] },
        { h: '3. Sua conta', p: [
          'Para usar o app é preciso criar uma conta com Google, Apple ou e-mail. Você precisa ter pelo menos 14 anos, dar informações verdadeiras e cuidar da sua senha. A conta é pessoal.',
        ] },
        { h: '4. Uso permitido', p: [
          'Você pode usar o app para estudar. Não é permitido copiar em massa o conteúdo, revender, tentar invadir ou sobrecarregar o serviço, criar contas falsas ou usar o app para algo ilegal. Se isso acontecer, podemos suspender ou excluir a conta.',
        ] },
        { h: '5. Propriedade intelectual', p: [
          'A marca Mi Nacionalidad, o design, o código, as explicações e as dicas pertencem à 011 HOUSE OÜ. As marcas de terceiros citadas pertencem aos seus donos.',
        ] },
        { h: '6. Pedido de ajuda', p: [
          'Se você pedir ajuda com o processo de nacionalidade, uma assessoria parceira pode falar com você. Qualquer serviço que você contratar com ela é um acordo separado entre você e a assessoria, com condições e preços próprios.',
        ] },
        { h: '7. Responsabilidade', p: [
          'Fazemos o possível para que o conteúdo esteja correto e atualizado, mas ele pode ter erros. Confira sempre as fontes oficiais. Na medida permitida pela lei, não respondemos por danos indiretos do uso do app. Nada nestes termos limita os direitos que a lei do seu país lhe dá como consumidor.',
        ] },
        { h: '8. Exclusão da conta', p: [
          'Você pode excluir a sua conta quando quiser em Minha conta ou em minacionalidad.es/eliminar-cuenta.',
        ] },
        { h: '9. Mudanças e lei aplicável', p: [
          'Podemos atualizar estes termos. Se a mudança for importante, avisaremos antes. Estes termos seguem a lei da Estônia, sem tirar a proteção que a lei do país onde você mora dá ao consumidor.',
        ] },
      ],
    },
    soporte: {
      titulo: 'Suporte',
      intro: 'Precisa de ajuda com o Mi Nacionalidad? Escreva para {email}. Respondemos em até 3 dias úteis, em português, espanhol ou inglês.',
      secoes: [
        { h: 'O app é grátis?', p: ['Sim. Todas as perguntas, explicações e provas de treino são gratuitas.'] },
        { h: 'Esqueci a senha ou não consigo entrar', p: ['Se você criou a conta com Google ou Apple, entre pelo mesmo botão. Se usou e-mail e senha, escreva para {email} a partir desse e-mail e ajudamos você.'] },
        { h: 'Como mudo o idioma?', p: ['Em Minha conta, escolha Português, Español ou English. As perguntas continuam em espanhol, como na prova.'] },
        { h: 'Como apago o meu progresso?', p: ['Em Minha conta, toque em Começar do zero. A conta continua, só as respostas e provas são apagadas.'] },
        { h: 'Como excluo a minha conta?', p: ['Em Minha conta, toque em Excluir minha conta. Sem acesso ao app, use minacionalidad.es/eliminar-cuenta.'] },
        { h: 'As perguntas são as oficiais?', p: ['Os textos seguem o Manual de preparação da prova CCSE 2027, publicado pelo Instituto Cervantes. O Mi Nacionalidad não tem vínculo com o Instituto Cervantes, que é quem organiza a prova e a inscrição.'] },
        { h: 'Fontes oficiais', p: [
          'O Mi Nacionalidad é um app independente e não é oficial. Não representa o Governo da Espanha, o Ministério da Justiça nem nenhuma entidade pública, e não tem vínculo com o Instituto Cervantes. A prova CCSE é organizada e corrigida pelo Instituto Cervantes, a instituição responsável por essa prova exigida para a nacionalidade espanhola por residência.',
          '- Manual CCSE 2027 (PDF), Instituto Cervantes: https://cervantes.org/sites/public/produccion/files/2026-12/Manual_CCSE_2027.pdf',
          '- Prova CCSE, Instituto Cervantes: https://cervantes.org/es/examenes/ccse',
          '- Nacionalidade por residência, Ministério da Justiça: https://www.mjusticia.gob.es/es/ciudadania/tramites/nacionalidad-residencia',
        ] },
      ],
    },
    eliminar: {
      titulo: 'Excluir a conta do Mi Nacionalidad',
      intro: 'Você pode excluir a sua conta e os seus dados a qualquer momento, de graça, de dois jeitos.',
      secoes: [
        { h: '1. Dentro do app (na hora)', p: [
          'No site ou no app, entre na sua conta, abra Minha conta e toque em Excluir minha conta. Confirme e pronto: a conta é excluída na hora.',
        ] },
        { h: '2. Por esta página (sem entrar no app)', p: [
          'Preencha o formulário abaixo com o e-mail da sua conta. Vamos escrever para esse e-mail para confirmar que o pedido é seu e excluir a conta em até 30 dias.',
        ] },
        { h: 'O que é apagado', p: [
          '- Sua conta e login (nome, e-mail, foto do Google).',
          '- Seu perfil: nacionalidade, idioma, data da prova e meta.',
          '- Todas as suas respostas e provas de treino.',
          '- Pedidos de ajuda ligados ao seu e-mail, quando o pedido é feito por esta página.',
        ] },
        { h: 'O que fica guardado', p: [
          '- O registro deste pedido (e-mail e data), por até 3 anos, só para comprovar que atendemos.',
          '- Se você excluir pelo app, um pedido de ajuda que já tenha enviado fica com a assessoria por até 2 anos, a menos que você peça para apagar por esta página ou por {email}.',
          '- Cópias de segurança são apagadas sozinhas em até 30 dias.',
        ] },
      ],
    },
  },
  es: {
    ui: {
      atualizado: 'Última actualización: 9 de diciembre de 2026',
      idioma: 'Idioma',
      navPriv: 'Privacidad',
      navTermos: 'Términos de uso',
      navSuporte: 'Soporte',
      navExcluir: 'Eliminar cuenta',
      abrirApp: 'Abrir Mi Nacionalidad',
      responsavel: 'Responsable',
      contato: 'Contacto',
      telefone: 'Teléfono',
      semVinculo: 'App independiente, sin vínculo con el Instituto Cervantes.',
      formTitulo: 'Pedir la eliminación de la cuenta',
      formEmail: 'E-mail de tu cuenta',
      formMotivo: 'Motivo (opcional)',
      formMotivoDica: 'Si quieres, cuéntanos por qué te vas. Nos ayuda a mejorar.',
      formEnviar: 'Pedir eliminación de la cuenta',
      formEnviando: 'Enviando...',
      formOk: 'Pedido recibido. Te escribiremos a ese e-mail para confirmarlo y eliminaremos la cuenta en un máximo de 30 días.',
      formErroEmail: 'Revisa el e-mail. Tiene que ser el mismo de tu cuenta.',
      formErro: 'No se ha podido enviar ahora. Inténtalo de nuevo en unos minutos o escribe a {email}.',
      formNovo: 'Hacer otro pedido',
    },
    privacidad: {
      titulo: 'Política de privacidad',
      intro: 'Esta política explica qué datos guarda Mi Nacionalidad (la web minacionalidad.es y las apps para iPhone y Android) sobre ti, para qué, con quién los comparte y cómo puedes verlos, corregirlos o borrarlos. Cumplimos el Reglamento General de Protección de Datos de la Unión Europea (RGPD).',
      secoes: [
        { h: '1. Quién es el responsable de tus datos', p: [
          'El responsable del tratamiento es 011 HOUSE OÜ, empresa registrada en Estonia, con domicilio en Tööstuse 75-71, 10416 Tallinn, Estonia. Teléfono: +34 617 065 328. E-mail para cualquier tema de privacidad: {email}.',
        ] },
        { h: '2. Qué datos guardamos', p: [
          '- Datos de la cuenta: nombre, e-mail y contraseña (guardada cifrada, nunca en texto). Si entras con Google o Apple, recibimos de ellos tu nombre, e-mail y, en el caso de Google, la foto de perfil.',
          '- Datos que indicas en la app: nacionalidad, idioma de la app, fecha de tu examen y meta de preguntas al día.',
          '- Tu estudio: las respuestas que das (acierto o fallo, fecha y modo de estudio) y el resultado de los exámenes de práctica.',
          '- Solicitud de ayuda, solo si tú la envías: nombre, WhatsApp, e-mail, nacionalidad, tiempo en España, situación del DELE, tu nota y tu consentimiento.',
          '- Solicitud de eliminación hecha en esta web: e-mail, motivo (si lo escribes) y fecha.',
          '- Datos técnicos que cualquier web recibe para funcionar, como la dirección IP y el tipo de navegador, en los registros de nuestros proveedores.',
          'No pedimos documentos, NIE, pasaporte, datos bancarios ni ubicación. No usamos publicidad, no vendemos datos y no hacemos seguimiento entre webs y apps.',
        ] },
        { h: '3. Para qué los usamos y con qué base legal', p: [
          '- Crear y mantener tu cuenta, guardar tu progreso, mostrar tu evolución y tus fallos: ejecución del contrato de uso de la app (art. 6.1.b RGPD).',
          '- Enviar tu solicitud de ayuda con el proceso de nacionalidad: tu consentimiento (art. 6.1.a), que das marcando la casilla del formulario y puedes retirar cuando quieras.',
          '- Mantener el servicio seguro, evitar abusos y corregir fallos: nuestro interés legítimo (art. 6.1.f).',
          '- Cumplir obligaciones legales y atender solicitudes de eliminación y otros derechos: obligación legal (art. 6.1.c).',
          'No tomamos decisiones automatizadas con efectos jurídicos sobre ti. La "nota de hoy" es solo una estimación para tu estudio.',
        ] },
        { h: '4. Solicitud de ayuda con la nacionalidad', p: [
          'Si pides ayuda dentro de la app, enviamos los datos del formulario a una asesoría colaboradora, especializada en nacionalidad española, que puede escribirte por WhatsApp o e-mail. Solo ocurre si envías el formulario y marcas el consentimiento. Desde ese momento, la asesoría también trata esos datos para atenderte. Para retirar el consentimiento o pedir que borremos esa solicitud, escribe a {email}.',
        ] },
        { h: '5. Con quién los compartimos', p: [
          'Usamos estos proveedores, que tratan los datos solo para darnos servicio y con contrato de protección de datos:',
          '- Supabase: base de datos e inicio de sesión. Los datos están en servidores de la Unión Europea (París, Francia).',
          '- Vercel: alojamiento de la web.',
          '- Google: inicio de sesión con Google (si lo eliges) y fuentes tipográficas de la web.',
          '- Apple: inicio de sesión con Apple en iPhone (si lo eliges).',
          '- Google Play y App Store: distribución de las apps, según sus propias políticas de privacidad.',
          'También compartimos datos cuando la ley lo exige, por ejemplo a petición de una autoridad.',
        ] },
        { h: '6. Transferencias fuera de la Unión Europea', p: [
          'Algunos proveedores (como Vercel y Google) son empresas de Estados Unidos. Cuando los datos salen de la Unión Europea, la transferencia está protegida por el Marco de Privacidad de Datos UE-EE. UU. o por las cláusulas contractuales tipo aprobadas por la Comisión Europea.',
        ] },
        { h: '7. Cuánto tiempo los guardamos', p: [
          '- Cuenta y progreso: mientras tengas cuenta. Cuando eliminas la cuenta, borramos estos datos al momento (en la app) o en un máximo de 30 días (solicitud en esta web).',
          '- Solicitud de ayuda: hasta 2 años después del último contacto, o antes si lo pides.',
          '- Registro de la solicitud de eliminación: hasta 3 años, solo para demostrar que la atendimos.',
          '- Las copias de seguridad de los proveedores se borran en su ciclo normal, en un máximo de 30 días.',
        ] },
        { h: '8. Cookies y almacenamiento en el dispositivo', p: [
          'No usamos cookies de publicidad ni de estadística. La web y las apps guardan en tu dispositivo solo lo necesario para funcionar: la sesión iniciada, el idioma elegido y preferencias como "ya vi la guía". Al ser técnicas y necesarias, no requieren consentimiento. Puedes borrarlas limpiando los datos del navegador o de la app.',
        ] },
        { h: '9. Tus derechos', p: [
          'Puedes pedir en cualquier momento: acceso a tus datos, rectificación, supresión, limitación del tratamiento, portabilidad (recibir una copia en un formato común) y oposición. Si el tratamiento se basa en tu consentimiento, puedes retirarlo cuando quieras, sin que afecte a lo hecho antes.',
          'Para ejercer cualquier derecho, escribe a {email} desde el e-mail de tu cuenta. Respondemos en un plazo máximo de un mes.',
          'Si crees que no hemos atendido bien tu solicitud, puedes reclamar ante la autoridad de protección de datos: en España, la Agencia Española de Protección de Datos (aepd.es); en Estonia, donde está registrada la empresa, la Andmekaitse Inspektsioon (aki.ee).',
        ] },
        { h: '10. Cómo eliminar tu cuenta', p: [
          'Dentro de la app: Mi cuenta y después Eliminar mi cuenta. La eliminación es inmediata. Sin acceso a la app, usa la página minacionalidad.es/eliminar-cuenta.',
        ] },
        { h: '11. Menores de edad', p: [
          'Mi Nacionalidad está pensado para adultos que preparan el examen de nacionalidad. No está dirigido a menores de 14 años y no guardamos sus datos a sabiendas. Si conoces algún caso, escribe a {email} y los borramos.',
        ] },
        { h: '12. Seguridad', p: [
          'Las conexiones van cifradas (HTTPS), las contraseñas se guardan cifradas y cada persona solo puede leer sus propios datos. Solo el equipo que administra la app accede al panel, con su propio inicio de sesión.',
        ] },
        { h: '13. Cambios en esta política', p: [
          'Si cambiamos algo importante, lo avisaremos en la app o por e-mail antes de que el cambio se aplique. La fecha de la última actualización está arriba de esta página.',
        ] },
      ],
    },
    terminos: {
      titulo: 'Términos de uso',
      intro: 'Estos términos se aplican a la web minacionalidad.es y a las apps Mi Nacionalidad para iPhone y Android. Al crear una cuenta, los aceptas.',
      secoes: [
        { h: '1. Quién ofrece el servicio', p: [
          'Mi Nacionalidad lo ofrece 011 HOUSE OÜ, Tööstuse 75-71, 10416 Tallinn, Estonia. Contacto: {email}.',
        ] },
        { h: '2. Qué es Mi Nacionalidad', p: [
          'Es una app gratuita de estudio para el examen CCSE, necesario para la nacionalidad española. Los textos de las preguntas siguen el manual oficial del examen. Las explicaciones y los trucos son nuestros.',
          'Mi Nacionalidad es independiente y no tiene vínculo con el Instituto Cervantes ni con el Gobierno de España. CCSE se menciona solo para describir el examen. La inscripción y el examen oficial se hacen a través del Instituto Cervantes.',
          'Usar la app no garantiza aprobar el examen ni obtener la nacionalidad. Podemos cambiar, pausar o cerrar funciones de la app en cualquier momento.',
        ] },
        { h: '3. Tu cuenta', p: [
          'Para usar la app hay que crear una cuenta con Google, Apple o e-mail. Debes tener al menos 14 años, dar información verdadera y cuidar tu contraseña. La cuenta es personal.',
        ] },
        { h: '4. Uso permitido', p: [
          'Puedes usar la app para estudiar. No está permitido copiar el contenido de forma masiva, revenderlo, intentar atacar o saturar el servicio, crear cuentas falsas ni usar la app para algo ilegal. Si ocurre, podemos suspender o eliminar la cuenta.',
        ] },
        { h: '5. Propiedad intelectual', p: [
          'La marca Mi Nacionalidad, el diseño, el código, las explicaciones y los trucos pertenecen a 011 HOUSE OÜ. Las marcas de terceros mencionadas pertenecen a sus titulares.',
        ] },
        { h: '6. Solicitud de ayuda', p: [
          'Si pides ayuda con el proceso de nacionalidad, una asesoría colaboradora puede contactarte. Cualquier servicio que contrates con ella es un acuerdo aparte entre tú y la asesoría, con sus propias condiciones y precios.',
        ] },
        { h: '7. Responsabilidad', p: [
          'Hacemos lo posible para que el contenido sea correcto y esté al día, pero puede tener errores. Consulta siempre las fuentes oficiales. En la medida en que la ley lo permita, no respondemos de daños indirectos por el uso de la app. Nada en estos términos limita los derechos que te da como consumidor la ley de tu país.',
        ] },
        { h: '8. Eliminación de la cuenta', p: [
          'Puedes eliminar tu cuenta cuando quieras en Mi cuenta o en minacionalidad.es/eliminar-cuenta.',
        ] },
        { h: '9. Cambios y ley aplicable', p: [
          'Podemos actualizar estos términos. Si el cambio es importante, lo avisaremos antes. Estos términos se rigen por la ley de Estonia, sin quitarte la protección que te da como consumidor la ley del país donde vives.',
        ] },
      ],
    },
    soporte: {
      titulo: 'Soporte',
      intro: '¿Necesitas ayuda con Mi Nacionalidad? Escribe a {email}. Respondemos en un máximo de 3 días laborables, en español, portugués o inglés.',
      secoes: [
        { h: '¿La app es gratis?', p: ['Sí. Todas las preguntas, explicaciones y exámenes de práctica son gratuitos.'] },
        { h: 'He olvidado la contraseña o no puedo entrar', p: ['Si creaste la cuenta con Google o Apple, entra con el mismo botón. Si usaste e-mail y contraseña, escribe a {email} desde ese e-mail y te ayudamos.'] },
        { h: '¿Cómo cambio el idioma?', p: ['En Mi cuenta, elige portugués, español o inglés. Las preguntas siguen en español, como en el examen.'] },
        { h: '¿Cómo borro mi progreso?', p: ['En Mi cuenta, toca Empezar de cero. La cuenta se mantiene, solo se borran las respuestas y los exámenes.'] },
        { h: '¿Cómo elimino mi cuenta?', p: ['En Mi cuenta, toca Eliminar mi cuenta. Sin acceso a la app, usa minacionalidad.es/eliminar-cuenta.'] },
        { h: '¿Las preguntas son las oficiales?', p: ['Los textos siguen el Manual de preparación de la prueba CCSE 2027, publicado por el Instituto Cervantes. Mi Nacionalidad no tiene vínculo con el Instituto Cervantes, que organiza el examen y la inscripción.'] },
        { h: 'Fuentes oficiales', p: [
          'Mi Nacionalidad es una app independiente y no es oficial. No representa al Gobierno de España, al Ministerio de Justicia ni a ninguna entidad pública, y no tiene ningún vínculo con el Instituto Cervantes. El examen CCSE lo organiza y lo califica el Instituto Cervantes, la institución responsable de esta prueba exigida para la nacionalidad española por residencia.',
          '- Manual CCSE 2027 (PDF), Instituto Cervantes: https://cervantes.org/sites/public/produccion/files/2026-12/Manual_CCSE_2027.pdf',
          '- Prueba CCSE, Instituto Cervantes: https://cervantes.org/es/examenes/ccse',
          '- Nacionalidad por residencia, Ministerio de Justicia: https://www.mjusticia.gob.es/es/ciudadania/tramites/nacionalidad-residencia',
        ] },
      ],
    },
    eliminar: {
      titulo: 'Eliminar la cuenta de Mi Nacionalidad',
      intro: 'Puedes eliminar tu cuenta y tus datos cuando quieras, gratis, de dos formas.',
      secoes: [
        { h: '1. Dentro de la app (al momento)', p: [
          'En la web o en la app, entra en tu cuenta, abre Mi cuenta y toca Eliminar mi cuenta. Confirma y listo: la cuenta se elimina al momento.',
        ] },
        { h: '2. En esta página (sin entrar en la app)', p: [
          'Rellena el formulario de abajo con el e-mail de tu cuenta. Te escribiremos a ese e-mail para confirmar que la solicitud es tuya y eliminaremos la cuenta en un máximo de 30 días.',
        ] },
        { h: 'Qué se borra', p: [
          '- Tu cuenta e inicio de sesión (nombre, e-mail, foto de Google).',
          '- Tu perfil: nacionalidad, idioma, fecha del examen y meta.',
          '- Todas tus respuestas y exámenes de práctica.',
          '- Las solicitudes de ayuda asociadas a tu e-mail, cuando la eliminación se pide en esta página.',
        ] },
        { h: 'Qué se conserva', p: [
          '- El registro de esta solicitud (e-mail y fecha), hasta 3 años, solo para demostrar que la atendimos.',
          '- Si eliminas la cuenta desde la app, una solicitud de ayuda que ya hubieras enviado se conserva hasta 2 años, salvo que pidas borrarla en esta página o en {email}.',
          '- Las copias de seguridad se borran solas en un máximo de 30 días.',
        ] },
      ],
    },
  },
  en: {
    ui: {
      atualizado: 'Last updated: 9 December 2026',
      idioma: 'Language',
      navPriv: 'Privacy',
      navTermos: 'Terms of use',
      navSuporte: 'Support',
      navExcluir: 'Delete account',
      abrirApp: 'Open Mi Nacionalidad',
      responsavel: 'Data controller',
      contato: 'Contact',
      telefone: 'Phone',
      semVinculo: 'Independent app, not affiliated with the Instituto Cervantes.',
      formTitulo: 'Request account deletion',
      formEmail: 'Your account email',
      formMotivo: 'Reason (optional)',
      formMotivoDica: 'If you like, tell us why you are leaving. It helps us improve.',
      formEnviar: 'Request account deletion',
      formEnviando: 'Sending...',
      formOk: 'Request received. We will write to that email to confirm and delete the account within 30 days.',
      formErroEmail: 'Check the email. It must be the one used for your account.',
      formErro: 'We could not send it right now. Try again in a few minutes or write to {email}.',
      formNovo: 'Make another request',
    },
    privacidad: {
      titulo: 'Privacy policy',
      intro: 'This policy explains what data Mi Nacionalidad (the website minacionalidad.es and the iPhone and Android apps) keeps about you, why, who we share it with and how you can see, correct or delete it. We follow the European Union General Data Protection Regulation (GDPR).',
      secoes: [
        { h: '1. Who is responsible for your data', p: [
          'The data controller is 011 HOUSE OÜ, a company registered in Estonia, at Tööstuse 75-71, 10416 Tallinn, Estonia. Phone: +34 617 065 328. Email for any privacy matter: {email}.',
        ] },
        { h: '2. What data we keep', p: [
          '- Account data: name, email and password (stored encrypted, never as plain text). If you sign in with Google or Apple, we receive your name, email and, for Google, your profile photo.',
          '- Data you enter in the app: nationality, app language, your test date and your daily question goal.',
          '- Your study: the answers you give (right or wrong, date and study mode) and your practice test results.',
          '- Help request, only if you send it yourself: name, WhatsApp, email, nationality, time in Spain, DELE status, your score and your consent.',
          '- Deletion request made on this website: email, reason (if you write one) and date.',
          '- Technical data that every website receives to work, such as IP address and browser type, in our providers\' logs.',
          'We do not ask for documents, NIE, passport, bank details or location. We do not use advertising, we do not sell data and we do not track you across websites and apps.',
        ] },
        { h: '3. Why we use it and on what legal basis', p: [
          '- To create and keep your account, save your progress and show your results and mistakes: performance of the contract to use the app (GDPR art. 6.1.b).',
          '- To pass on your request for help with the citizenship process: your consent (art. 6.1.a), which you give by ticking the box on the form and can withdraw at any time.',
          '- To keep the service secure, prevent abuse and fix bugs: our legitimate interest (art. 6.1.f).',
          '- To meet legal obligations and handle deletion and other rights requests: legal obligation (art. 6.1.c).',
          'We do not make automated decisions with legal effects on you. "Your score today" is only an estimate to guide your study.',
        ] },
        { h: '4. Help with your citizenship application', p: [
          'If you ask for help inside the app, we send the form data to a partner advisory firm specialised in Spanish citizenship, which may contact you by WhatsApp or email. This only happens if you send the form and tick the consent box. From then on, the firm also processes that data to assist you. To withdraw your consent or ask us to delete that request, write to {email}.',
        ] },
        { h: '5. Who we share it with', p: [
          'We use these service providers, which process data only to serve us and under a data processing agreement:',
          '- Supabase: database and sign-in. Data is stored on servers in the European Union (Paris, France).',
          '- Vercel: website hosting.',
          '- Google: Sign in with Google (if you choose it) and website fonts.',
          '- Apple: Sign in with Apple on iPhone (if you choose it).',
          '- Google Play and the App Store: app distribution, under their own privacy policies.',
          'We also share data when the law requires it, for example at the request of an authority.',
        ] },
        { h: '6. Transfers outside the European Union', p: [
          'Some providers (such as Vercel and Google) are United States companies. When data leaves the European Union, the transfer is protected by the EU-US Data Privacy Framework or by the standard contractual clauses approved by the European Commission.',
        ] },
        { h: '7. How long we keep it', p: [
          '- Account and progress: for as long as you have an account. When you delete your account, we erase this data immediately (in the app) or within 30 days (request on this website).',
          '- Help request: up to 2 years after the last contact, or sooner if you ask.',
          '- Record of the deletion request: up to 3 years, only to prove we handled it.',
          '- Providers\' backups are erased in their normal cycle, within 30 days.',
        ] },
        { h: '8. Cookies and storage on your device', p: [
          'We do not use advertising or analytics cookies. The website and apps store on your device only what they need to work: your sign-in session, the language you chose and preferences such as "guide already seen". As they are technical and necessary, they do not require consent. You can remove them by clearing your browser or app data.',
        ] },
        { h: '9. Your rights', p: [
          'At any time you can ask for: access to your data, correction, erasure, restriction of processing, portability (a copy in a common format) and objection. Where processing is based on your consent, you can withdraw it at any time, without affecting what was done before.',
          'To exercise any right, write to {email} from your account email. We reply within one month.',
          'If you think we did not handle your request properly, you can complain to a data protection authority: in Spain, the Agencia Española de Protección de Datos (aepd.es); in Estonia, where the company is registered, the Andmekaitse Inspektsioon (aki.ee).',
        ] },
        { h: '10. How to delete your account', p: [
          'In the app: My account, then Delete my account. Deletion is immediate. Without access to the app, use minacionalidad.es/eliminar-cuenta.',
        ] },
        { h: '11. Children', p: [
          'Mi Nacionalidad is made for adults preparing for the citizenship test. It is not aimed at children under 14 and we do not knowingly keep their data. If you know of such a case, write to {email} and we will delete it.',
        ] },
        { h: '12. Security', p: [
          'Connections are encrypted (HTTPS), passwords are stored encrypted and each person can only read their own data. Only the team that runs the app can access the admin panel, with its own sign-in.',
        ] },
        { h: '13. Changes to this policy', p: [
          'If we change anything important, we will tell you in the app or by email before the change applies. The last update date is at the top of this page.',
        ] },
      ],
    },
    terminos: {
      titulo: 'Terms of use',
      intro: 'These terms apply to the website minacionalidad.es and to the Mi Nacionalidad apps for iPhone and Android. By creating an account, you accept them.',
      secoes: [
        { h: '1. Who provides the service', p: [
          'Mi Nacionalidad is provided by 011 HOUSE OÜ, Tööstuse 75-71, 10416 Tallinn, Estonia. Contact: {email}.',
        ] },
        { h: '2. What Mi Nacionalidad is', p: [
          'It is a free study app for the CCSE test, required for Spanish citizenship. The question texts follow the official test manual. The explanations and tips are our own.',
          'Mi Nacionalidad is independent and is not affiliated with the Instituto Cervantes or the Government of Spain. CCSE is mentioned only to describe the test. Registration and the official test are handled by the Instituto Cervantes.',
          'Using the app does not guarantee that you will pass the test or be granted citizenship. We may change, pause or close app features at any time.',
        ] },
        { h: '3. Your account', p: [
          'To use the app you need an account with Google, Apple or email. You must be at least 14, give true information and keep your password safe. The account is personal.',
        ] },
        { h: '4. Acceptable use', p: [
          'You may use the app to study. You may not copy the content in bulk, resell it, try to attack or overload the service, create fake accounts or use the app for anything illegal. If that happens, we may suspend or delete the account.',
        ] },
        { h: '5. Intellectual property', p: [
          'The Mi Nacionalidad brand, design, code, explanations and tips belong to 011 HOUSE OÜ. Third-party trademarks mentioned belong to their owners.',
        ] },
        { h: '6. Help requests', p: [
          'If you ask for help with the citizenship process, a partner advisory firm may contact you. Any service you hire from them is a separate agreement between you and that firm, with its own terms and prices.',
        ] },
        { h: '7. Liability', p: [
          'We do our best to keep the content correct and up to date, but it may contain errors. Always check official sources. To the extent permitted by law, we are not liable for indirect damages from using the app. Nothing in these terms limits the rights the law of your country gives you as a consumer.',
        ] },
        { h: '8. Deleting your account', p: [
          'You can delete your account at any time in My account or at minacionalidad.es/eliminar-cuenta.',
        ] },
        { h: '9. Changes and governing law', p: [
          'We may update these terms. If the change is important, we will tell you first. These terms are governed by the law of Estonia, without removing the consumer protection given by the law of the country where you live.',
        ] },
      ],
    },
    soporte: {
      titulo: 'Support',
      intro: 'Need help with Mi Nacionalidad? Write to {email}. We reply within 3 working days, in English, Spanish or Portuguese.',
      secoes: [
        { h: 'Is the app free?', p: ['Yes. All questions, explanations and practice tests are free.'] },
        { h: 'I forgot my password or cannot sign in', p: ['If you created your account with Google or Apple, sign in with the same button. If you used email and password, write to {email} from that email and we will help you.'] },
        { h: 'How do I change the language?', p: ['In My account, choose Portuguese, Spanish or English. The questions stay in Spanish, as in the real test.'] },
        { h: 'How do I reset my progress?', p: ['In My account, tap Start over. Your account stays, only your answers and tests are erased.'] },
        { h: 'How do I delete my account?', p: ['In My account, tap Delete my account. Without access to the app, use minacionalidad.es/eliminar-cuenta.'] },
        { h: 'Are these the official questions?', p: ['The texts follow the CCSE 2027 preparation manual published by the Instituto Cervantes. Mi Nacionalidad is not affiliated with the Instituto Cervantes, which runs the test and registration.'] },
        { h: 'Official sources', p: [
          'Mi Nacionalidad is an independent, unofficial app. It does not represent the Government of Spain, the Ministry of Justice or any public body, and it is not affiliated with the Instituto Cervantes. The CCSE test is run and graded by the Instituto Cervantes, the institution responsible for this test, which is required for Spanish citizenship by residence.',
          '- CCSE 2027 manual (PDF), Instituto Cervantes: https://cervantes.org/sites/public/produccion/files/2026-12/Manual_CCSE_2027.pdf',
          '- CCSE test, Instituto Cervantes: https://cervantes.org/es/examenes/ccse',
          '- Citizenship by residence, Ministry of Justice: https://www.mjusticia.gob.es/es/ciudadania/tramites/nacionalidad-residencia',
        ] },
      ],
    },
    eliminar: {
      titulo: 'Delete your Mi Nacionalidad account',
      intro: 'You can delete your account and your data at any time, free of charge, in two ways.',
      secoes: [
        { h: '1. In the app (immediately)', p: [
          'On the website or in the app, sign in, open My account and tap Delete my account. Confirm and you are done: the account is deleted immediately.',
        ] },
        { h: '2. On this page (without signing in)', p: [
          'Fill in the form below with your account email. We will write to that email to confirm the request is yours and delete the account within 30 days.',
        ] },
        { h: 'What is deleted', p: [
          '- Your account and sign-in (name, email, Google photo).',
          '- Your profile: nationality, language, test date and goal.',
          '- All your answers and practice tests.',
          '- Help requests linked to your email, when deletion is requested on this page.',
        ] },
        { h: 'What is kept', p: [
          '- The record of this request (email and date), for up to 3 years, only to prove we handled it.',
          '- If you delete the account in the app, a help request you had already sent is kept for up to 2 years, unless you ask us to erase it on this page or at {email}.',
          '- Backups are erased automatically within 30 days.',
        ] },
      ],
    },
  },
};
