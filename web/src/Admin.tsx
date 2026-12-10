// Painel de administração: visão geral, pessoas (com relatório individual), leads e perguntas difíceis.
// Os dados vêm de funções do banco que só respondem para e-mails cadastrados em admin_emails.
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { supabase } from './supabase';
import { urlAudio } from './audio';
import { BY, NOTA_PASSA, QS, T, calcular, eIbero, nomePais, posBandeira } from './logic';
import { Avatar, Bandeira, Flag, Icone, NomeMarca, Titulo } from './ui';

type Serie = { d: string; novos: number; ativos: number; respostas: number; provas: number };
type Resumo = {
  usuarios: number; novos_7d: number; novos_30d: number; ativos_hoje: number; ativos_7d: number;
  respostas: number; acerto_geral: number | null; provas: number; nota_media_ultima: number | null;
  aptos_ultima: number; com_prova: number; leads: Record<string, number> | null; leads_novos: number;
  funil: Record<string, number>; nacionalidades: { nac: string; n: number }[]; idiomas: Record<string, number> | null;
  notas_ultima: { nota: number; n: number }[]; serie: Serie[]; provas_proximas: number;
};
type Pessoa = {
  id: string; email: string; created_at: string; nome: string | null; nacionalidade: string | null; idioma: string | null;
  data_prova: string | null; respostas: number; vistas: number; acerto: number | null; provas: number;
  ultima_nota: number | null; melhor_nota: number | null; ultima_atividade: string | null; lead_status: string | null; whatsapp: string | null;
};
type Lead = {
  id: number; user_id: string | null; kind: string; nome: string | null; whatsapp: string | null; email: string | null; email_conta: string | null;
  nacionalidade: string | null; tempo_espanha: string | null; dele: string | null; nota: number | null; idioma: string | null;
  status: string; anotacao: string | null; created_at: string; variante?: string | null;
};
type Relatorio = {
  id: string; email: string; criado: string; ultimo_login: string | null;
  perfil: { nome: string | null; nacionalidade: string | null; idioma: string; data_prova: string | null; meta_diaria: number } | null;
  ultimas: { id: number; ok: boolean }[]; tentativas: number; provas: { s: number; em: string }[];
  atividade: { d: string; n: number }[]; recentes: { id: number; ok: boolean; modo: string; em: string }[]; leads: Lead[];
};

const VINHO = '#65103B', VERMELHO = '#ED1C2A', AMARELO = '#FEBE10', VERDE = '#1F8A4C', CINZA = '#4A4344';
const card = { background: '#FFFFFF', borderRadius: 20, padding: 22 } as const;
const STATUS: Record<string, { rotulo: string; bg: string; cor: string }> = {
  novo: { rotulo: 'Novo', bg: '#FCE7E9', cor: '#961B29' },
  contatado: { rotulo: 'Contatado', bg: '#FFF4D2', cor: '#8a6400' },
  cliente: { rotulo: 'Virou cliente', bg: '#E3F3E9', cor: VERDE },
  descartado: { rotulo: 'Descartado', bg: '#F0EFEF', cor: CINZA },
};

function quando(iso: string | null) {
  if (!iso) return 'nunca';
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 2) return 'agora';
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? 'ontem' : `há ${d} dias`;
}
function data(iso: string | null) {
  if (!iso) return '–';
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'Europe/Madrid', day: '2-digit', month: '2-digit', year: '2-digit' }).format(new Date(iso.length === 10 ? iso + 'T12:00:00' : iso));
}
function diasAte(iso: string | null) {
  if (!iso) return null;
  return Math.round((new Date(iso + 'T12:00:00').getTime() - Date.now()) / 86400000);
}
function waLink(numero: string, nome: string | null) {
  const msg = `Olá${nome ? ', ' + nome.split(' ')[0] : ''}! Vi que você está treinando para a prova CCSE no Mi Nacionalidad. Posso te ajudar com o processo de nacionalidade espanhola?`;
  return `https://wa.me/${numero.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(msg)}`;
}
const Pill = ({ children, bg, cor }: { children: ReactNode; bg: string; cor: string }) => (
  <span style={{ display: 'inline-block', fontSize: 13, fontWeight: 700, padding: '4px 10px', borderRadius: 99, background: bg, color: cor, whiteSpace: 'nowrap' }}>{children}</span>
);
const NotaPill = ({ n }: { n: number | null }) => n == null ? <span style={{ color: '#918B8B' }}>–</span> :
  <Pill bg={n >= NOTA_PASSA ? '#E3F3E9' : '#FCE7E9'} cor={n >= NOTA_PASSA ? VERDE : '#961B29'}>{n} · {n >= NOTA_PASSA ? 'APTO' : 'NO APTO'}</Pill>;

function useRpc<X>(nome: string, args?: Record<string, unknown>) {
  const [dados, setDados] = useState<X | null>(null);
  const [erro, setErro] = useState('');
  const chave = JSON.stringify(args || {});
  const carregar = useCallback(async () => {
    const { data: d, error } = await supabase.rpc(nome, args || {});
    if (error) setErro(error.code === '42501' ? 'Seu usuário não tem acesso ao painel.' : 'Não conseguimos carregar. Tente de novo.');
    else { setErro(''); setDados(d as X); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nome, chave]);
  useEffect(() => { carregar(); }, [carregar]);
  return { dados, erro, recarregar: carregar };
}

// ---------------------------------------------------------------- PAINEL (aplicativo só do administrador)
type Secao = 'geral' | 'aovivo' | 'pessoas' | 'leads' | 'exclusoes' | 'perguntas' | 'recursos' | 'notificacoes' | 'audios' | 'exportar';
const SECOES: Secao[] = ['geral', 'aovivo', 'pessoas', 'leads', 'exclusoes', 'perguntas', 'recursos', 'notificacoes', 'audios', 'exportar'];
const lerSecao = (): Secao => { const h = window.location.hash.replace(/^#\/?/, '').replace(/^painel\/?/, ''); return (SECOES as string[]).includes(h) ? (h as Secao) : 'geral'; };
const sv = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
const ICONES: Record<Secao, JSX.Element> = {
  geral: <svg {...sv}><path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z" /></svg>,
  aovivo: <svg {...sv}><path d="M22 12h-4l-3 9L9 3l-3 9H2" /></svg>,
  pessoas: <svg {...sv}><circle cx="9" cy="8" r="4" /><path d="M2 21a7 7 0 0 1 14 0M17 4a4 4 0 0 1 0 8M22 21a7 7 0 0 0-4-6.3" /></svg>,
  leads: <svg {...sv}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>,
  perguntas: <svg {...sv}><circle cx="12" cy="12" r="9" /><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h0" /></svg>,
  recursos: <svg {...sv}><rect x="2" y="7" width="20" height="10" rx="5" /><circle cx="16" cy="12" r="3" /></svg>,
  audios: <svg {...sv}><path d="M11 5 6 9H3v6h3l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></svg>,
  exportar: <svg {...sv}><path d="M12 3v12M7 10l5 5 5-5M4 21h16" /></svg>,
  exclusoes: <svg {...sv}><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" /></svg>,
  notificacoes: <svg {...sv}><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" /></svg>,
};
// Menu de cima: poucas entradas; cada grupo abre a primeira seção e mostra as outras em abas
type Grupo = { k: string; rotulo: string; icone: Secao; secoes: Secao[] };
const GRUPOS: Grupo[] = [
  { k: 'geral', rotulo: 'Visão geral', icone: 'geral', secoes: ['geral', 'aovivo'] },
  { k: 'pessoas', rotulo: 'Pessoas', icone: 'pessoas', secoes: ['pessoas', 'leads', 'exclusoes'] },
  { k: 'perguntas', rotulo: 'Perguntas', icone: 'perguntas', secoes: ['perguntas', 'audios'] },
  { k: 'recursos', rotulo: 'Ligar e desligar', icone: 'recursos', secoes: ['recursos'] },
  { k: 'notificacoes', rotulo: 'Notificações', icone: 'notificacoes', secoes: ['notificacoes'] },
  { k: 'exportar', rotulo: 'Exportar', icone: 'exportar', secoes: ['exportar'] },
];
const grupoDe = (k: Secao) => GRUPOS.find((g) => g.secoes.includes(k))!;
const ROTULOS: Record<Secao, string> = { geral: 'Visão geral', aovivo: 'Ao vivo', pessoas: 'Pessoas', leads: 'Leads', exclusoes: 'Exclusões', perguntas: 'Perguntas', recursos: 'Ligar e desligar', notificacoes: 'Notificações', audios: 'Áudio das perguntas', exportar: 'Exportar' };

export function AdminApp({ email, sair, foto = '', nome = '' }: { email: string; sair: () => void; foto?: string; nome?: string }) {
  const [secao, setSecao] = useState<Secao>(lerSecao());
  const [pessoa, setPessoa] = useState<string | null>(null);
  const [mais, setMais] = useState(false);
  const [atualizado, setAtualizado] = useState(new Date());
  const resumo = useRpc<Resumo>('admin_resumo');
  const pessoas = useRpc<Pessoa[]>('admin_usuarios', { p_busca: '', p_limite: 1000 });
  const leads = useRpc<Lead[]>('admin_leads');
  const ret = useRpc<Retencao[]>('admin_retencao');
  const feed = useRpc<Evento[]>('admin_feed', { p_limite: 120 });
  const exclusoes = useRpc<PedidoExclusao[]>('admin_pedidos_exclusao');

  const recarregar = useCallback(() => { resumo.recarregar(); pessoas.recarregar(); leads.recarregar(); ret.recarregar(); feed.recarregar(); exclusoes.recarregar(); setAtualizado(new Date()); },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [resumo.recarregar, pessoas.recarregar, leads.recarregar, ret.recarregar, feed.recarregar, exclusoes.recarregar]);
  // Atualiza sozinho a cada minuto enquanto a aba estiver aberta
  useEffect(() => { const id = window.setInterval(() => { if (!document.hidden) recarregar(); }, 60000); return () => window.clearInterval(id); }, [recarregar]);
  useEffect(() => { const f = () => setSecao(lerSecao()); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  const ir = (k: Secao) => { setMais(false); window.location.hash = '/painel/' + k; setSecao(k); window.scrollTo({ top: 0 }); };

  const novosExclusao = (exclusoes.dados || []).filter((p) => p.status === 'novo').length;
  const badge = (k: Secao) => (k === 'leads' ? resumo.dados?.leads_novos : k === 'pessoas' ? resumo.dados?.usuarios : k === 'exclusoes' ? novosExclusao : null) || null;
  const alerta = (g: Grupo) => g.secoes.reduce((n, k) => n + (k === 'leads' || k === 'exclusoes' ? Number(badge(k) || 0) : 0), 0) || null;
  const item = (g: Grupo) => (
    <button key={g.k} className="topo-item adm-item" onClick={() => ir(g.secoes[0])} aria-current={g.secoes.includes(secao) ? 'page' : undefined}>
      {ICONES[g.icone]}<span>{g.rotulo}</span>
      {alerta(g) && <span className="topo-badge">{alerta(g)}</span>}
    </button>
  );
  const grupo = grupoDe(secao);
  const hora = new Intl.DateTimeFormat('pt-BR', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit' }).format(atualizado);

  return (
    <div className="shell">
      <header className="topo">
        <div className="topo-dentro">
          <button className="topo-marca" onClick={() => ir('geral')} aria-label="Visão geral"><Bandeira h={26} /><NomeMarca size={20} /></button>
          <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1, color: VINHO, background: '#F2E3EB', borderRadius: 99, padding: '6px 12px', flex: 'none' }}>PAINEL</span>
          <span style={{ flex: 1 }} />
          <span className="adm-hora" style={{ fontSize: 14, color: CINZA, whiteSpace: 'nowrap' }}>Atualizado às {hora}</span>
          <button className="btn btn-line" onClick={recarregar} style={{ height: 40, fontSize: 14, flex: 'none' }}>Atualizar</button>
          <span className="topo-conta" style={{ cursor: 'default' }}>
            <span className="topo-aro"><Avatar foto={foto} nome={nome || email} s={38} fundo={VINHO} cor="#FFFFFF" fonte={17} /></span>
            <span className="topo-conta-txt"><strong>{(nome || email).split(/[ @]/)[0]}</strong><span>Administrador</span></span>
          </span>
          <button onClick={sair} style={{ flex: 'none', border: '1px solid #B5B1B1', background: '#FFFFFF', color: VINHO, borderRadius: 99, height: 44, padding: '0 18px', fontWeight: 700, fontSize: 15 }}>Sair</button>
        </div>
        <div className="topo-dentro adm-secoes">
          <nav className="topo-nav" aria-label="Menu do painel" style={{ justifyContent: 'flex-start' }}>
            {GRUPOS.map(item)}
          </nav>
        </div>
      </header>
      <header className="topo-mobile">
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Bandeira h={24} /><NomeMarca size={18} /><span style={{ fontSize: 12, fontWeight: 700, color: CINZA, marginLeft: 4 }}>PAINEL</span></span>
        <button onClick={sair} style={{ border: '1px solid #B5B1B1', background: '#FFFFFF', color: VINHO, borderRadius: 10, height: 36, padding: '0 12px', fontWeight: 600, fontSize: 14 }}>Sair</button>
      </header>
      <nav className="abas" aria-label="Menu do painel">
        {(['geral', 'aovivo', 'pessoas', 'leads'] as Secao[]).map((k) => (
          <button key={k} className="aba" onClick={() => ir(k)} aria-current={secao === k ? 'page' : undefined}>
            <span style={{ position: 'relative', display: 'flex' }}>{ICONES[k]}{k === 'leads' && badge(k) ? <span className="aba-badge">{badge(k)}</span> : null}</span>
            <span className="aba-rotulo">{k === 'geral' ? 'Geral' : ROTULOS[k]}</span>
          </button>
        ))}
        <button className="aba" onClick={() => setMais(true)} aria-current={['exclusoes', 'perguntas', 'recursos', 'notificacoes', 'audios', 'exportar'].includes(secao) ? 'page' : undefined} aria-haspopup="dialog">
          <svg {...sv}><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></svg><span className="aba-rotulo">Mais</span>
        </button>
      </nav>
      {mais && (
        <div className="folha-fundo" onClick={() => setMais(false)}>
          <div className="folha" role="dialog" aria-modal="true" aria-label="Mais opções" onClick={(e) => e.stopPropagation()}>
            <span aria-hidden style={{ width: 40, height: 5, borderRadius: 99, background: '#E2E0E0', alignSelf: 'center', marginBottom: 6 }} />
            {(['exclusoes', 'perguntas', 'recursos', 'notificacoes', 'audios', 'exportar'] as Secao[]).map((k) => <button key={k} className="folha-item" onClick={() => ir(k)}>{ICONES[k]}{ROTULOS[k]}{k === 'exclusoes' && novosExclusao ? ` (${novosExclusao})` : ''}</button>)}
            <button className="btn btn-line" onClick={() => setMais(false)} style={{ marginTop: 8 }}>Fechar</button>
          </div>
        </div>
      )}
      <main className="conteudo">
        <div className="miolo">
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <Titulo sub={SUBS[secao]}>{ROTULOS[secao]}</Titulo>
            <span className="adm-so-cel" style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, color: CINZA }}>
              Atualizado às {hora}
              <button className="btn btn-line" onClick={recarregar} style={{ height: 40, fontSize: 14 }}>Atualizar</button>
            </span>
          </div>
          {grupo.secoes.length > 1 && (
            <div className="adm-sub" role="tablist" aria-label={grupo.rotulo}>
              {grupo.secoes.map((k) => (
                <button key={k} role="tab" aria-selected={secao === k} onClick={() => ir(k)}>
                  {ROTULOS[k]}{badge(k) ? <span className="adm-sub-n" style={k === 'pessoas' ? { background: '#F2E3EB', color: VINHO } : undefined}>{badge(k)}</span> : null}
                </button>
              ))}
            </div>
          )}
          {resumo.erro ? <div style={{ ...card, fontSize: 17 }}>{resumo.erro}</div> : !resumo.dados ? <div style={{ ...card, fontSize: 17 }}>Carregando…</div> : (
            <>
              {secao === 'geral' && <Geral r={resumo.dados} pessoas={pessoas.dados || []} abrir={setPessoa} irLeads={() => ir('leads')} ret={ret.dados || []} feed={feed.dados || []} irFeed={() => ir('aovivo')} />}
              {secao === 'aovivo' && <AoVivo feed={feed.dados || []} abrir={setPessoa} />}
              {secao === 'pessoas' && <Pessoas lista={pessoas.dados || []} abrir={setPessoa} />}
              {secao === 'leads' && <TesteAjuda />}
              {secao === 'leads' && <Leads lista={leads.dados || []} mudou={() => { leads.recarregar(); resumo.recarregar(); pessoas.recarregar(); }} abrir={setPessoa} />}
              {secao === 'exclusoes' && <Exclusoes lista={exclusoes.dados} erro={exclusoes.erro} mudou={() => { exclusoes.recarregar(); resumo.recarregar(); pessoas.recarregar(); leads.recarregar(); }} />}
              {secao === 'perguntas' && <Perguntas />}
              {secao === 'recursos' && <Recursos />}
              {secao === 'notificacoes' && <><TesteNotif /><Notificacoes /></>}
              {secao === 'audios' && <Audios />}
              {secao === 'exportar' && <Exportar r={resumo.dados} pessoas={pessoas.dados || []} leads={leads.dados || []} ret={ret.dados || []} />}
            </>
          )}
        </div>
      </main>
      {pessoa && <RelatorioPessoa id={pessoa} fechar={() => setPessoa(null)} />}
    </div>
  );
}
const SUBS: Record<Secao, string> = {
  geral: 'Como o Mi Nacionalidad está indo, em uma tela.',
  aovivo: 'Tudo o que acontece, do mais recente para o mais antigo.',
  pessoas: 'Quem tem conta, como está estudando e quem está pronto.',
  leads: 'Quem pediu ajuda ou deixou contato.',
  exclusoes: 'Pedidos feitos em minacionalidad.es/eliminar-cuenta (quem exclui pelo app não aparece aqui: já sai na hora).',
  perguntas: 'Onde as pessoas mais erram.',
  recursos: 'O que aparece no site para todo mundo.',
  notificacoes: 'Escreva uma notificação e mande para os celulares com o app instalado.',
  audios: 'Voz do ElevenLabs lendo o enunciado de cada pergunta, sempre em espanhol.',
  exportar: 'Baixe os dados em planilha (abre no Excel e no Google Sheets).',
};

// ---------------------------------------------------------------- VISÃO GERAL
function Kpi({ rotulo, valor, sub, destaque }: { rotulo: string; valor: ReactNode; sub?: ReactNode; destaque?: boolean }) {
  return (
    <div style={{ ...card, background: destaque ? VINHO : '#FFFFFF', color: destaque ? '#FFFFFF' : VINHO, display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span style={{ fontSize: 14, fontWeight: 600, color: destaque ? '#F2E3EB' : CINZA }}>{rotulo}</span>
      <span className="gs" style={{ fontSize: 38, fontWeight: 700, lineHeight: 1 }}>{valor}</span>
      {sub && <span style={{ fontSize: 14, color: destaque ? '#E7C9D8' : CINZA }}>{sub}</span>}
    </div>
  );
}

function Geral({ r, pessoas, abrir, irLeads, ret, feed, irFeed }: { r: Resumo; pessoas: Pessoa[]; abrir: (id: string) => void; irLeads: () => void; ret: Retencao[]; feed: Evento[]; irFeed: () => void }) {
  const [met, setMet] = useState<'respostas' | 'ativos' | 'novos' | 'provas'>('respostas');
  const pct = (a: number, b: number) => (b ? Math.round((100 * a) / b) : 0);
  const max = Math.max(1, ...r.serie.map((s) => s[met]));
  const total30 = r.serie.reduce((x, s) => x + s[met], 0);
  const f = r.funil;
  const etapas: [string, number][] = [
    ['Criaram conta', f.contas], ['Completaram nome e país', f.perfil], ['Responderam alguma pergunta', f.respondeu],
    ['Fizeram prova de treino', f.fez_prova], ['Tiraram 15 ou mais', f.apto],
  ];
  const notas = Array.from({ length: 26 }, (_, i) => r.notas_ultima.find((x) => x.nota === i)?.n || 0);
  const maxNota = Math.max(1, ...notas);
  const ibero = r.nacionalidades.filter((x) => eIbero(x.nac)).reduce((a, x) => a + x.n, 0);
  const totalNac = r.nacionalidades.reduce((a, x) => a + x.n, 0);

  // Quem vale uma conversa: nota alta ou prova chegando, e ainda não pediu ajuda
  const quentes = pessoas.map((p) => {
    const motivos: string[] = [];
    const dias = diasAte(p.data_prova);
    if ((p.melhor_nota ?? 0) >= NOTA_PASSA) motivos.push(`Já tirou ${p.melhor_nota} na prova de treino`);
    if (dias != null && dias >= 0 && dias <= 45) motivos.push(dias === 0 ? 'A prova é hoje' : `Prova em ${dias} dias`);
    if (p.respostas >= 150) motivos.push(`${p.respostas} respostas: estuda muito`);
    if (p.nacionalidade && eIbero(p.nacionalidade)) motivos.push('Ibero-americano: 2 anos de residência');
    return { p, motivos, peso: motivos.length + ((p.melhor_nota ?? 0) >= NOTA_PASSA ? 1 : 0) };
  }).filter((x) => x.motivos.length >= 2 && !x.p.lead_status).sort((a, b) => b.peso - a.peso).slice(0, 6);

  return (
    <>
      <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(150px, 100%), 1fr))', gap: 14 }}>
        <Kpi destaque rotulo="Pessoas com conta" valor={r.usuarios} sub={`+${r.novos_7d} nos últimos 7 dias`} />
        <Kpi rotulo="Treinaram hoje" valor={r.ativos_hoje} sub={`${r.ativos_7d} nos últimos 7 dias`} />
        <Kpi rotulo="Respostas" valor={r.respostas.toLocaleString('pt-BR')} sub={`${r.acerto_geral ?? 0}% de acerto geral`} />
        <Kpi rotulo="Provas de treino" valor={r.provas} sub={r.nota_media_ultima != null ? `Nota média: ${r.nota_media_ultima} de 25` : 'Ninguém fez ainda'} />
        <Kpi rotulo="Aptos na última prova" valor={`${pct(r.aptos_ultima, r.com_prova)}%`} sub={`${r.aptos_ultima} de ${r.com_prova} pessoas`} />
        <button onClick={irLeads} className="card-btn" style={{ ...card, border: 0, textAlign: 'left', background: AMARELO, color: VINHO, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span style={{ fontSize: 14, fontWeight: 700 }}>Leads novos</span>
          <span className="gs" style={{ fontSize: 38, fontWeight: 700, lineHeight: 1 }}>{r.leads_novos}</span>
          <span style={{ fontSize: 14, textDecoration: 'underline' }}>Ver e chamar no WhatsApp</span>
        </button>
      </div>

      <Semana serie={r.serie} />

      <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(420px, 100%), 1fr))' }}>
        <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontSize: 20 }}>Últimos 30 dias</h2>
            <div role="radiogroup" aria-label="Indicador" style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {([['respostas', 'Respostas'], ['ativos', 'Pessoas ativas'], ['novos', 'Contas novas'], ['provas', 'Provas']] as const).map(([k, rot]) => (
                <button key={k} role="radio" aria-checked={met === k} onClick={() => setMet(k)} style={{ height: 32, padding: '0 10px', borderRadius: 99, border: `1px solid ${met === k ? VINHO : '#E2E0E0'}`, background: met === k ? VINHO : '#FFFFFF', color: met === k ? '#FFFFFF' : VINHO, fontSize: 13, fontWeight: 600 }}>{rot}</button>
              ))}
            </div>
          </div>
          <div style={{ fontSize: 14, color: CINZA }}>Total no período: <strong style={{ color: VINHO }}>{total30.toLocaleString('pt-BR')}</strong></div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 170, borderBottom: '2px solid #E2E0E0' }} aria-label="Gráfico de barras dos últimos 30 dias">
            {r.serie.map((s) => (
              <div key={s.d} title={`${data(s.d)}: ${s[met]}`} style={{ flex: 1, minWidth: 0, height: `${Math.max(s[met] ? 4 : 0, (s[met] / max) * 100)}%`, background: s[met] ? VERMELHO : 'transparent', borderRadius: '4px 4px 0 0' }} />
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#918B8B' }}><span>{data(r.serie[0]?.d)}</span><span>hoje</span></div>
        </div>

        <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 20 }}>Funil</h2>
          {etapas.map(([rot, n], i) => {
            const ant = i ? etapas[i - 1][1] : n;
            return (
              <div key={rot} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                  <span style={{ fontWeight: 600 }}>{rot}</span>
                  <span style={{ color: CINZA }}><strong style={{ color: VINHO }}>{n}</strong>{i > 0 && ` · ${pct(n, ant)}% da etapa anterior`}</span>
                </div>
                <div style={{ height: 14, background: '#F0EFEF', borderRadius: 99, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${Math.min(100, pct(n, f.contas))}%`, background: VINHO, borderRadius: 99 }} />
                </div>
              </div>
            );
          })}
          <div style={{ marginTop: 4, padding: '12px 14px', background: '#FFF4D2', borderRadius: 14, display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 14 }}>
            <span><strong>Pediram ajuda:</strong> {f.pediu_ajuda} <span style={{ color: CINZA }}>(conta também quem pediu sem cadastro)</span></span>
          </div>
        </div>
      </div>

      <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(420px, 100%), 1fr))' }}>
        <RetencaoCard ret={ret} />
        <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <h2 style={{ margin: 0, fontSize: 20 }}>Agora há pouco</h2>
            <button onClick={irFeed} style={{ border: 0, background: 'transparent', color: VINHO, fontWeight: 700, textDecoration: 'underline', fontSize: 14 }}>Ver tudo</button>
          </div>
          <ListaEventos feed={feed.slice(0, 7)} abrir={abrir} />
        </div>
      </div>

      <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 14, background: '#FFF4D2' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'baseline' }}>
          <h2 style={{ margin: 0, fontSize: 20 }}>Vale uma conversa</h2>
          <span style={{ fontSize: 14, color: CINZA }}>Nota alta, prova chegando ou muito estudo, e ainda não pediram ajuda</span>
        </div>
        {quentes.length === 0 ? <span style={{ fontSize: 16, color: CINZA }}>Ninguém por enquanto. Assim que alguém se destacar, aparece aqui.</span> : (
          <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))', gap: 12 }}>
            {quentes.map(({ p, motivos }) => (
              <button key={p.id} onClick={() => abrir(p.id)} className="card-btn" style={{ textAlign: 'left', border: 0, background: '#FFFFFF', borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 8, color: VINHO }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>{p.nacionalidade && <Flag pos={posBandeira(p.nacionalidade)} />}<span style={{ fontWeight: 700, fontSize: 17 }}>{p.nome || p.email}</span></span>
                {motivos.map((m) => <span key={m} style={{ fontSize: 14, color: CINZA }}>• {m}</span>)}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(360px, 100%), 1fr))' }}>
        <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 20 }}>Notas na última prova de treino</h2>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-end', gap: 2, height: 140, borderBottom: '2px solid #E2E0E0' }}>
            <div style={{ position: 'absolute', left: `${(15 / 26) * 100}%`, top: 0, bottom: 0, borderLeft: `2px dashed ${VERDE}` }} />
            {notas.map((n, i) => <div key={i} title={`Nota ${i}: ${n}`} style={{ flex: 1, height: `${(n / maxNota) * 100}%`, background: i >= NOTA_PASSA ? VERDE : '#E7C9D8', borderRadius: '3px 3px 0 0' }} />)}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#918B8B' }}><span>0</span><span style={{ color: VERDE, fontWeight: 700 }}>passa com 15</span><span>25</span></div>
        </div>
        <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 20 }}>De onde vêm</h2>
            <span style={{ fontSize: 14, color: CINZA }}>{pct(ibero, totalNac)}% ibero-americanos (2 anos)</span>
          </div>
          {r.nacionalidades.length === 0 && <span style={{ color: CINZA }}>Sem dados ainda.</span>}
          {r.nacionalidades.slice(0, 8).map((x) => (
            <div key={x.nac} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Flag pos={posBandeira(x.nac)} />
              <span style={{ width: 130, fontSize: 15, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{nomePais(x.nac, 'pt')}</span>
              <div style={{ flex: 1, height: 10, background: '#F0EFEF', borderRadius: 99 }}><div style={{ height: '100%', width: `${pct(x.n, r.nacionalidades[0].n)}%`, background: VERMELHO, borderRadius: 99 }} /></div>
              <span style={{ width: 34, textAlign: 'right', fontWeight: 700 }}>{x.n}</span>
            </div>
          ))}
          <span style={{ fontSize: 14, color: CINZA, marginTop: 4 }}>Provas marcadas nos próximos 30 dias: <strong style={{ color: VINHO }}>{r.provas_proximas}</strong></span>
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- PESSOAS
function Pessoas({ lista, abrir }: { lista: Pessoa[]; abrir: (id: string) => void }) {
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState('todos');
  const filtros: [string, string, (p: Pessoa) => boolean][] = [
    ['todos', 'Todas', () => true],
    ['aptos', 'Aptas (última prova)', (p) => (p.ultima_nota ?? -1) >= NOTA_PASSA],
    ['prova', 'Fizeram prova', (p) => p.provas > 0],
    ['paradas', 'Paradas há 7 dias', (p) => !p.ultima_atividade || Date.now() - new Date(p.ultima_atividade).getTime() > 7 * 86400000],
    ['ajuda', 'Pediram ajuda', (p) => !!p.lead_status],
    ['marcada', 'Prova marcada', (p) => { const d = diasAte(p.data_prova); return d != null && d >= 0; }],
  ];
  const q = busca.trim().toLowerCase();
  const fn = filtros.find((x) => x[0] === filtro)![2];
  const visiveis = lista.filter(fn).filter((p) => !q || (p.nome || '').toLowerCase().includes(q) || p.email.toLowerCase().includes(q));
  const th = { textAlign: 'left' as const, padding: '12px 10px', fontSize: 13, color: CINZA, fontWeight: 700, borderBottom: '1px solid #E2E0E0', whiteSpace: 'nowrap' as const };
  const td = { padding: '12px 10px', borderBottom: '1px solid #F0EFEF', fontSize: 15, verticalAlign: 'middle' as const };
  return (
    <>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <input className="campo" style={{ maxWidth: 360 }} placeholder="Buscar por nome ou e-mail" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar pessoa" />
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {filtros.map(([k, rot, f]) => (
            <button key={k} onClick={() => setFiltro(k)} aria-pressed={filtro === k} style={{ height: 36, padding: '0 12px', borderRadius: 99, border: `1px solid ${filtro === k ? VINHO : '#E2E0E0'}`, background: filtro === k ? VINHO : '#FFFFFF', color: filtro === k ? '#FFFFFF' : VINHO, fontSize: 14, fontWeight: 600 }}>{rot} · {lista.filter(f).length}</button>
          ))}
        </div>
      </div>
      <div style={{ ...card, padding: 0, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 900 }}>
          <thead><tr><th style={th}>Pessoa</th><th style={th}>Última atividade</th><th style={th}>Perguntas vistas</th><th style={th}>Acerto</th><th style={th}>Provas</th><th style={th}>Última nota</th><th style={th}>Data da prova</th><th style={th}>Ajuda</th></tr></thead>
          <tbody>
            {visiveis.map((p) => (
              <tr key={p.id} onClick={() => abrir(p.id)} style={{ cursor: 'pointer' }} tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') abrir(p.id); }}>
                <td style={td}><span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>{p.nacionalidade ? <Flag pos={posBandeira(p.nacionalidade)} /> : <span style={{ width: 32 }} />}<span><span style={{ display: 'block', fontWeight: 700 }}>{p.nome || 'Sem nome'}</span><span style={{ display: 'block', fontSize: 13, color: CINZA }}>{p.email}</span></span></span></td>
                <td style={td}>{quando(p.ultima_atividade)}</td>
                <td style={td}>{p.vistas} <span style={{ color: '#918B8B', fontSize: 13 }}>de 300</span></td>
                <td style={td}>{p.acerto == null ? '–' : `${p.acerto}%`}</td>
                <td style={td}>{p.provas}</td>
                <td style={td}><NotaPill n={p.ultima_nota} /></td>
                <td style={td}>{p.data_prova ? `${data(p.data_prova)}${(diasAte(p.data_prova) ?? -1) >= 0 ? ` · ${diasAte(p.data_prova)} d` : ''}` : '–'}</td>
                <td style={td}>{p.lead_status ? <Pill bg={STATUS[p.lead_status].bg} cor={STATUS[p.lead_status].cor}>{STATUS[p.lead_status].rotulo}</Pill> : '–'}</td>
              </tr>
            ))}
            {visiveis.length === 0 && <tr><td style={{ ...td, color: CINZA }} colSpan={8}>Ninguém com esse filtro.</td></tr>}
          </tbody>
        </table>
      </div>
      <span style={{ fontSize: 14, color: CINZA }}>Quem treina sem cadastro não aparece aqui: o progresso dessas pessoas fica só no navegador delas.</span>
    </>
  );
}

// ---------------------------------------------------------------- RELATÓRIO DE UMA PESSOA
function RelatorioPessoa({ id, fechar }: { id: string; fechar: () => void }) {
  const { dados: r, erro } = useRpc<Relatorio>('admin_usuario', { p_id: id });
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') fechar(); };
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f);
  }, [fechar]);
  const c = useMemo(() => (r ? calcular(r.ultimas.map((u) => ({ id: u.id, ok: u.ok }))) : null), [r]);
  const nome = r?.perfil?.nome || r?.email || '';
  const dias = diasAte(r?.perfil?.data_prova || null);
  const zap = r?.leads.find((l) => l.whatsapp)?.whatsapp;

  // Mapa de calor: últimas 17 semanas
  const calor = useMemo(() => {
    if (!r) return [];
    const m = new Map(r.atividade.map((a) => [a.d, a.n]));
    const hoje = new Date(); const out: { d: string; n: number }[] = [];
    for (let i = 118; i >= 0; i--) { const d = new Date(hoje.getTime() - i * 86400000); const k = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(d); out.push({ d: k, n: m.get(k) || 0 }); }
    return out;
  }, [r]);
  const maxCalor = Math.max(1, ...calor.map((x) => x.n));
  const erros = r ? r.ultimas.filter((u) => !u.ok).slice(0, 8) : [];

  return (
    <div className="modal-fundo" role="dialog" aria-modal="true" aria-label={`Relatório de ${nome}`} onClick={fechar} style={{ justifyContent: 'flex-end', alignItems: 'stretch', padding: 0 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: 'min(760px, 100%)', background: '#FAF7F2', height: '100%', overflowY: 'auto', padding: 28, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 14, fontWeight: 700, color: CINZA, letterSpacing: 1 }}>RELATÓRIO</span>
          <button className="btn btn-line" onClick={fechar} style={{ height: 40, fontSize: 15 }}>Fechar</button>
        </div>
        {erro && <div style={card}>{erro}</div>}
        {!r || !c ? !erro && <div style={card}>Carregando…</div> : (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
              <span className="gs" style={{ width: 64, height: 64, borderRadius: 99, background: VINHO, color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 700 }}>{nome[0]?.toUpperCase()}</span>
              <span style={{ flex: 1, minWidth: 200 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 24, fontWeight: 700 }} className="gs">{r.perfil?.nacionalidade && <Flag pos={posBandeira(r.perfil.nacionalidade)} />}{r.perfil?.nome || 'Sem nome'}</span>
                <span style={{ display: 'block', fontSize: 15, color: CINZA, marginTop: 4, overflowWrap: 'anywhere' }}>
                  {r.perfil?.nacionalidade && `${nomePais(r.perfil.nacionalidade, 'pt')} · `}{r.email}
                </span>
                <span style={{ display: 'block', fontSize: 14, color: CINZA, marginTop: 4 }}>Conta criada em {data(r.criado)} · último acesso {quando(r.ultimo_login)} · idioma {(r.perfil?.idioma || 'pt').toUpperCase()}</span>
              </span>
              {zap && <a className="btn" href={waLink(zap, r.perfil?.nome || null)} target="_blank" rel="noopener noreferrer" style={{ background: VERDE, color: '#FFFFFF', height: 46, fontSize: 15 }}>Chamar no WhatsApp</a>}
            </div>

            <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(150px, 100%), 1fr))', gap: 12 }}>
              <Kpi destaque rotulo="Nota hoje" valor={c.temNota ? `${c.nota}` : '–'} sub={c.temNota ? (c.nota >= NOTA_PASSA ? 'APTO' : `faltam ${NOTA_PASSA - c.nota}`) : 'sem respostas'} />
              <Kpi rotulo="Perguntas vistas" valor={`${c.vistas}`} sub={`de 300 · ${r.tentativas} respostas`} />
              <Kpi rotulo="Provas de treino" valor={r.provas.length} sub={r.provas.length ? `melhor: ${Math.max(...r.provas.map((p) => p.s))}` : 'nenhuma'} />
              <Kpi rotulo="Data da prova" valor={dias == null ? '–' : dias < 0 ? 'passou' : `${dias} d`} sub={r.perfil?.data_prova ? data(r.perfil.data_prova) : 'não informou'} />
            </div>

            <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h3 style={{ margin: 0, fontSize: 18 }}>Por assunto</h3>
              {c.tarefas.map((t) => (
                <div key={t.n} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ width: 150, fontSize: 15, fontWeight: 600 }}>{t.curto.pt}</span>
                  <div style={{ flex: 1, height: 12, background: '#F0EFEF', borderRadius: 99, overflow: 'hidden' }}><div style={{ height: '100%', width: `${Math.round(t.acc * 100)}%`, background: t.acc >= 0.8 ? VERDE : t.acc >= 0.6 ? AMARELO : VERMELHO }} /></div>
                  <span style={{ width: 120, fontSize: 13, color: CINZA, textAlign: 'right' }}>{t.seen ? `${Math.round(t.acc * 100)}% · ${t.seen}/${t.total}` : 'não estudou'}</span>
                </div>
              ))}
            </div>

            <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))', gap: 16 }}>
              <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <h3 style={{ margin: 0, fontSize: 18 }}>Provas de treino</h3>
                {r.provas.length === 0 ? <span style={{ color: CINZA }}>Ainda não fez nenhuma.</span> : (
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-end', gap: 8, height: 120, borderBottom: '2px solid #E2E0E0' }}>
                    <div style={{ position: 'absolute', left: 0, right: 0, bottom: `${(15 / 25) * 100}%`, borderTop: `2px dashed ${VERDE}` }} />
                    {r.provas.slice(-10).map((p, i) => <div key={i} title={`${data(p.em)}: ${p.s}`} style={{ flex: 1, maxWidth: 40, height: `${(p.s / 25) * 100}%`, background: p.s >= NOTA_PASSA ? VERDE : '#961B29', borderRadius: '6px 6px 0 0' }} />)}
                  </div>
                )}
              </div>
              <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <h3 style={{ margin: 0, fontSize: 18 }}>Constância (17 semanas)</h3>
                <div style={{ display: 'grid', gridTemplateRows: 'repeat(7, 12px)', gridAutoFlow: 'column', gap: 3 }} aria-label="Dias com estudo">
                  {calor.map((x) => <span key={x.d} title={`${data(x.d)}: ${x.n} respostas`} style={{ width: 12, height: 12, borderRadius: 3, background: x.n ? `rgba(237,28,42,${0.25 + 0.75 * (x.n / maxCalor)})` : '#F0EFEF' }} />)}
                </div>
                <span style={{ fontSize: 13, color: CINZA }}>{(() => { const n = calor.filter((x) => x.n).length; return n === 1 ? '1 dia com estudo' : `${n} dias com estudo`; })()}</span>
              </div>
            </div>

            <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 18 }}>Erra hoje ({c.errIds.length})</h3>
              {erros.length === 0 && <span style={{ color: CINZA }}>Nenhum erro pendente.</span>}
              {erros.map((e) => <span key={e.id} lang="es" style={{ fontSize: 15, padding: '6px 0', borderBottom: '1px solid #F0EFEF' }}>{BY[e.id]?.[1]} <span style={{ color: '#918B8B', fontSize: 13 }}>· {T.find((t) => t.n === Math.floor(e.id / 1000))?.curto.pt}</span></span>)}
            </div>

            {r.leads.length > 0 && (
              <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: 18 }}>Pedidos</h3>
                {r.leads.map((l) => (
                  <div key={l.id} style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', fontSize: 15 }}>
                    <Pill bg={STATUS[l.status].bg} cor={STATUS[l.status].cor}>{STATUS[l.status].rotulo}</Pill>
                    <span>{l.kind === 'ajuda' ? 'Pediu ajuda' : 'Guardou progresso'} em {data(l.created_at)}</span>
                    {l.whatsapp && <span style={{ color: CINZA }}>{l.whatsapp}</span>}
                    {l.tempo_espanha && <span style={{ color: CINZA }}>· {l.tempo_espanha}</span>}
                    {l.dele && <span style={{ color: CINZA }}>· DELE: {l.dele}</span>}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- LEADS (quadro)
function Leads({ lista, mudou, abrir }: { lista: Lead[]; mudou: () => void; abrir: (id: string) => void }) {
  const [salvando, setSalvando] = useState<number | null>(null);
  const mover = async (l: Lead, status: string) => {
    setSalvando(l.id);
    await supabase.rpc('admin_lead_status', { p_id: l.id, p_status: status });
    setSalvando(null); mudou();
  };
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(250px, 100%), 1fr))', gap: 14, alignItems: 'start' }}>
      {Object.entries(STATUS).map(([k, s]) => {
        const col = lista.filter((l) => l.status === k);
        return (
          <div key={k} style={{ background: '#F0EFEF', borderRadius: 18, padding: 12, display: 'flex', flexDirection: 'column', gap: 10, minHeight: 160, maxHeight: '75vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '2px 4px' }}>
              <Pill bg={s.bg} cor={s.cor}>{s.rotulo}</Pill><strong>{col.length}</strong>
            </div>
            {col.map((l) => (
              <div key={l.id} style={{ background: '#FFFFFF', borderRadius: 14, padding: 14, display: 'flex', flexDirection: 'column', gap: 6, opacity: salvando === l.id ? 0.5 : 1 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{l.nacionalidade && <Flag pos={posBandeira(l.nacionalidade)} />}<strong style={{ fontSize: 16 }}>{l.nome || 'Sem nome'}</strong></span>
                <span style={{ fontSize: 13, color: CINZA }}>{l.kind === 'whatsapp' ? 'Abriu o WhatsApp (B)' : l.kind === 'ajuda' ? (l.variante === 'a' ? 'Deixou o WhatsApp (A)' : 'Quer ajuda') : 'Guardou progresso'} · {quando(l.created_at)}</span>
                <span style={{ fontSize: 14 }}>{[l.tempo_espanha, l.dele && `DELE: ${l.dele}`, l.nota != null && `nota ${l.nota}`].filter(Boolean).join(' · ') || '–'}</span>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                  {l.whatsapp && <a href={waLink(l.whatsapp, l.nome)} target="_blank" rel="noopener noreferrer" style={{ fontSize: 13, fontWeight: 700, color: '#FFFFFF', background: VERDE, borderRadius: 8, padding: '6px 10px', textDecoration: 'none' }}>WhatsApp</a>}
                  {l.user_id && <button onClick={() => abrir(l.user_id!)} style={{ fontSize: 13, fontWeight: 700, color: VINHO, background: '#F2E3EB', border: 0, borderRadius: 8, padding: '6px 10px' }}>Relatório</button>}
                  <select aria-label="Mudar situação" value={l.status} onChange={(e) => mover(l, e.target.value)} style={{ fontSize: 13, borderRadius: 8, border: '1px solid #B5B1B1', padding: '5px 6px', color: VINHO, background: '#FFFFFF' }}>
                    {Object.entries(STATUS).map(([k2, s2]) => <option key={k2} value={k2}>{s2.rotulo}</option>)}
                  </select>
                </div>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- TESTE A/B DA PÁGINA DE ASSESSORIA
type ResultadoAB = { variante: string; abriram: number; contatos: number; clientes: number };
function TesteAjuda() {
  const res = useRpc<ResultadoAB[]>('admin_teste_ab_ajuda');
  const [versao, setVersao] = useState('teste');
  const [numero, setNumero] = useState('');
  const [aviso, setAviso] = useState('');
  useEffect(() => {
    supabase.from('config_site').select('key,value').then(({ data }) => {
      const m: Record<string, string> = {};
      ((data as { key: string; value: string }[]) || []).forEach((r) => { m[r.key] = r.value; });
      setVersao(m.ajuda_versao || 'teste'); setNumero(m.whatsapp_assessoria || '');
    });
  }, []);
  const salvar = async (key: string, value: string) => {
    setAviso('');
    const { error } = await supabase.rpc('admin_definir_config', { p_key: key, p_value: value });
    setAviso(error ? 'Não deu para salvar: ' + error.message : 'Salvo. Vale para quem abrir a página a partir de agora.');
  };
  const nome: Record<string, string> = { a: 'A · deixa o WhatsApp', b: 'B · Falar no WhatsApp' };
  const semNumero = !numero.replace(/[^0-9]/g, '');
  return (
    <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <h2 style={{ margin: 0, fontSize: 20 }}>Teste A/B da página de assessoria</h2>
      <span style={{ fontSize: 14, color: CINZA }}>Cada pessoa é sorteada uma vez e vê sempre a mesma versão. "Abriram" conta pessoas, não visitas. Na B, contato = tocou no botão; se mandou mesmo a mensagem, só dá para ver no WhatsApp da assessoria.</span>
      {semNumero && <span style={{ fontSize: 15, fontWeight: 700, color: '#961B29' }}>Sem o número do WhatsApp da assessoria, todo mundo vê a versão A. Coloque o número abaixo para o teste começar.</span>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))', gap: 12 }}>
        {(res.dados || []).map((r) => (
          <div key={r.variante} style={{ background: '#FAF7F2', borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <strong>{nome[r.variante] || r.variante}</strong>
            <span className="gs" style={{ fontSize: 30, fontWeight: 700 }}>{r.abriram ? Math.round((r.contatos / r.abriram) * 100) + '%' : '–'}</span>
            <span style={{ fontSize: 14, color: CINZA }}>{r.contatos} contatos de {r.abriram} pessoas que abriram · {r.clientes} viraram cliente</span>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14, fontWeight: 700 }}>Quem vê o quê
          <select value={versao} onChange={(e) => { setVersao(e.target.value); salvar('ajuda_versao', e.target.value); }} style={{ height: 44, borderRadius: 10, border: '1px solid #B5B1B1', padding: '0 10px', fontSize: 15, color: VINHO, background: '#FFFFFF' }}>
            <option value="teste">Teste: metade A, metade B</option>
            <option value="a">Todo mundo vê a A</option>
            <option value="b">Todo mundo vê a B</option>
          </select>
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14, fontWeight: 700 }}>WhatsApp da assessoria (com código do país)
          <input value={numero} onChange={(e) => setNumero(e.target.value)} inputMode="tel" placeholder="+34 600 000 000" style={{ height: 44, borderRadius: 10, border: '1px solid #B5B1B1', padding: '0 12px', fontSize: 15, color: VINHO, width: 220 }} />
        </label>
        <button onClick={() => salvar('whatsapp_assessoria', numero)} style={{ height: 44, padding: '0 18px', borderRadius: 10, border: 0, background: VINHO, color: '#FFFFFF', fontWeight: 700 }}>Salvar número</button>
      </div>
      {aviso && <span role="status" style={{ fontSize: 14, fontWeight: 600 }}>{aviso}</span>}
    </div>
  );
}

// ---------------------------------------------------------------- TESTE A/B DA TELA DE PEDIR NOTIFICAÇÕES (app)
type ResultadoNotif = { variante: string; viram: number; ativaram: number; negaram: number; agora_nao: number };
function TesteNotif() {
  const res = useRpc<ResultadoNotif[]>('admin_teste_ab_notif');
  const [versao, setVersao] = useState('teste');
  const [aviso, setAviso] = useState('');
  useEffect(() => {
    supabase.from('config_site').select('key,value').eq('key', 'notif_versao').then(({ data }) => {
      const r = (data as { key: string; value: string }[] | null)?.[0];
      if (r) setVersao(r.value || 'teste');
    });
  }, []);
  const salvar = async (value: string) => {
    setAviso('');
    const { error } = await supabase.rpc('admin_definir_config', { p_key: 'notif_versao', p_value: value });
    setAviso(error ? 'Não deu para salvar: ' + error.message : 'Salvo. Vale para quem ainda não viu a tela.');
  };
  const nome: Record<string, string> = { a: 'A · notificação de exemplo', b: 'B · novidades em destaque' };
  return (
    <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <h2 style={{ margin: 0, fontSize: 20 }}>Teste A/B da tela de pedir notificações (app)</h2>
      <span style={{ fontSize: 14, color: CINZA }}>A tela aparece uma vez, depois de completar o perfil. Cada pessoa é sorteada uma vez e vê sempre a mesma versão. "Ativaram" = tocou em Ativar e permitiu no celular. "Negaram" = tocou em Ativar mas recusou no celular.</span>
      {res.erro && <span style={{ color: '#961B29' }}>{res.erro}</span>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))', gap: 12 }}>
        {(res.dados || []).map((r) => (
          <div key={r.variante} style={{ background: '#FAF7F2', borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <strong>{nome[r.variante] || r.variante}</strong>
            <span className="gs" style={{ fontSize: 30, fontWeight: 700 }}>{r.viram ? Math.round((r.ativaram / r.viram) * 100) + '%' : '–'}</span>
            <span style={{ fontSize: 14, color: CINZA }}>{r.ativaram} ativaram de {r.viram} que viram · {r.negaram} negaram · {r.agora_nao} agora não</span>
          </div>
        ))}
      </div>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14, fontWeight: 700, alignSelf: 'flex-start' }}>Quem vê o quê
        <select value={versao} onChange={(e) => { setVersao(e.target.value); salvar(e.target.value); }} style={{ height: 44, borderRadius: 10, border: '1px solid #B5B1B1', padding: '0 10px', fontSize: 15, color: VINHO, background: '#FFFFFF' }}>
          <option value="teste">Teste: metade A, metade B</option>
          <option value="a">Todo mundo vê a A</option>
          <option value="b">Todo mundo vê a B</option>
        </select>
      </label>
      {aviso && <span role="status" style={{ fontSize: 14, fontWeight: 600 }}>{aviso}</span>}
    </div>
  );
}

// ---------------------------------------------------------------- PERGUNTAS
function Perguntas() {
  const { dados } = useRpc<{ id: number; tentativas: number; acerto: number }[]>('admin_perguntas', { p_minimo: 3 });
  const lista = dados || [];
  const porAssunto = T.map((t) => {
    const qs = lista.filter((q) => Math.floor(q.id / 1000) === t.n);
    const tent = qs.reduce((a, q) => a + q.tentativas, 0);
    const ac = tent ? Math.round(qs.reduce((a, q) => a + q.acerto * q.tentativas, 0) / tent) : null;
    return { ...t, ac, tent };
  });
  return (
    <>
      <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(190px, 100%), 1fr))', gap: 14 }}>
        {porAssunto.map((t) => (
          <div key={t.n} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 15, fontWeight: 700 }}>{t.curto.pt}</span>
            <span className="gs" style={{ fontSize: 32, fontWeight: 700 }}>{t.ac == null ? '–' : `${t.ac}%`}</span>
            <span style={{ fontSize: 13, color: CINZA }}>de acerto · {t.tent} respostas · {t.noExame} na prova</span>
          </div>
        ))}
      </div>
      <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <h2 style={{ margin: '0 0 8px', fontSize: 20 }}>As que mais derrubam</h2>
        <span style={{ fontSize: 14, color: CINZA, marginBottom: 8 }}>Perguntas com pelo menos 3 respostas, da menor para a maior taxa de acerto. Boas candidatas a uma explicação melhor ou a um post.</span>
        {lista.length === 0 && <span style={{ color: CINZA }}>Ainda não há respostas suficientes.</span>}
        {lista.slice(0, 20).map((q) => {
          const p = BY[q.id];
          return (
            <div key={q.id} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #F0EFEF', flexWrap: 'wrap' }}>
              <span style={{ width: 56, fontWeight: 800, color: q.acerto < 50 ? '#961B29' : VINHO }} className="gs">{q.acerto}%</span>
              <span style={{ flex: 1, minWidth: 240 }}>
                <span lang="es" style={{ display: 'block', fontWeight: 600 }}>{p?.[1]}</span>
                <span style={{ fontSize: 13, color: CINZA }}>Certa: <span lang="es">{p ? p[2][p[3]] : ''}</span> · {T.find((t) => t.n === Math.floor(q.id / 1000))?.curto.pt} · {q.tentativas} respostas</span>
              </span>
            </div>
          );
        })}
      </div>
    </>
  );
}

// ---------------------------------------------------------------- LIGAR E DESLIGAR
type Plataforma = 'web' | 'android' | 'ios';
type Recurso = { key: string; enabled: boolean; descricao: string | null } & Partial<Record<Plataforma, boolean>>;
const PLATAFORMAS: { k: Plataforma; nome: string }[] = [
  { k: 'web', nome: 'Site' },
  { k: 'android', nome: 'Android' },
  { k: 'ios', nome: 'iPhone' },
];
const valorEm = (r: Recurso, p: Plataforma) => r[p] ?? r.enabled;
const EXPLICA: Record<string, string> = {
  assinatura: 'Mostra "by HolaNomad" embaixo do nome, em todas as telas. Desligado, ninguém sabe quem fez.',
  ajuda: 'Chamada para a assessoria da HolaNomad (menu, cartões e página com teste A/B; o teste fica em Pessoas > Leads). Desligada, o site parece só um treino gratuito.',
  estudar: 'Sessões de 10 perguntas com explicação.',
  prova: 'Prova de treino com 25 perguntas e 45 minutos.',
  assuntos: 'Tela de estudo por assunto.',
  erros: 'Lista de perguntas erradas para revisar.',
  evolucao: 'Gráficos de provas e acerto por assunto.',
  ouvir: 'Botão "Ouvir" na pergunta: lê só o enunciado em espanhol com a voz do ElevenLabs (gere os áudios em Áudio das perguntas antes de ligar).',
  lembrete: 'Apps: notificação diária às 19h de Madri para quem ainda não bateu a meta do dia (a pessoa precisa aceitar notificações no celular). No site não faz nada.',
  instalar_app: 'No celular, convida quem já tem conta a pôr o site na tela de início (como um app). Quem diz "agora não" só vê de novo depois de 5 dias.',
};
function Recursos() {
  const [lista, setLista] = useState<Recurso[] | null>(null);
  const [salvando, setSalvando] = useState('');
  const [aviso, setAviso] = useState('');
  const carregar = useCallback(async () => {
    const { data: d } = await supabase.from('feature_flags').select('*').order('key');
    setLista((d as Recurso[]) || []);
  }, []);
  useEffect(() => { carregar(); }, [carregar]);
  const porPlataforma = !!lista?.length && 'web' in lista[0];
  const trocar = async (r: Recurso, p: Plataforma) => {
    const id = r.key + ':' + p;
    setSalvando(id); setAviso('');
    const { error } = porPlataforma
      ? await supabase.rpc('admin_definir_recurso_plataforma', { p_key: r.key, p_plataforma: p, p_ligado: !valorEm(r, p) })
      : await supabase.rpc('admin_definir_recurso', { p_key: r.key, p_ligado: !r.enabled });
    setSalvando('');
    if (error) setAviso('Não deu para salvar. Tente de novo.');
    else { setAviso(p === 'web' ? 'Salvo. Vale para quem abrir o site a partir de agora.' : 'Salvo. Vale na próxima vez que o app for aberto.'); carregar(); }
  };
  const ordem = ['assinatura', 'ajuda', 'estudar', 'prova', 'assuntos', 'erros', 'evolucao', 'login_google', 'login_apple', 'instalar_app', 'ouvir', 'lembrete'];
  const ordenada = (lista || []).slice().sort((a, b) => (ordem.indexOf(a.key) + 99) % 99 - (ordem.indexOf(b.key) + 99) % 99);
  const plats = porPlataforma ? PLATAFORMAS : PLATAFORMAS.slice(0, 1);
  return (
    <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 4 }}>
      <h2 style={{ margin: '0 0 4px', fontSize: 20 }}>Ligar e desligar</h2>
      <span style={{ fontSize: 15, color: CINZA, marginBottom: 10 }}>
        {porPlataforma
          ? 'Cada recurso liga e desliga separado no site, no app Android e no app iPhone. O que fica desligado some daquela plataforma para todo mundo, inclusive do guia do primeiro acesso.'
          : 'O que fica desligado some do site para todo mundo, inclusive do guia do primeiro acesso.'}
      </span>
      {!lista && <span>Carregando…</span>}
      {porPlataforma && (
        <div style={{ display: 'flex', gap: 16, justifyContent: 'flex-end', padding: '0 0 6px' }}>
          {plats.map((p) => <span key={p.k} style={{ width: 72, textAlign: 'center', fontSize: 14, fontWeight: 700, color: CINZA }}>{p.nome}</span>)}
        </div>
      )}
      {ordenada.map((r) => (
        <div key={r.key} style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 16, padding: '14px 0', borderTop: '1px solid #F0EFEF' }}>
          <span style={{ flex: '1 1 260px', minWidth: 0 }}>
            <span style={{ display: 'block', fontWeight: 700, fontSize: 17 }}>{r.descricao || r.key}</span>
            <span style={{ display: 'block', fontSize: 14, color: CINZA, marginTop: 2 }}>{EXPLICA[r.key] || ''}</span>
          </span>
          <span style={{ display: 'flex', gap: 16, marginLeft: 'auto' }}>
            {plats.map((p) => {
              const on = valorEm(r, p.k);
              const ocupado = salvando === r.key + ':' + p.k;
              return (
                <span key={p.k} style={{ width: 72, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <button role="switch" aria-checked={on} aria-label={`${r.descricao || r.key} no ${p.nome}`} disabled={!!salvando} onClick={() => trocar(r, p.k)}
                    style={{ width: 56, height: 32, borderRadius: 99, border: 0, padding: 3, background: on ? VERDE : '#B5B1B1', display: 'flex', justifyContent: on ? 'flex-end' : 'flex-start', opacity: ocupado ? 0.5 : 1 }}>
                    <span style={{ width: 26, height: 26, borderRadius: 99, background: '#FFFFFF', display: 'block' }} />
                  </button>
                  <span style={{ fontSize: 13, fontWeight: 700, color: on ? VERDE : CINZA }}>{on ? 'Ligado' : 'Desligado'}</span>
                </span>
              );
            })}
          </span>
        </div>
      ))}
      {aviso && <span role="status" style={{ fontSize: 15, fontWeight: 600, marginTop: 8 }}>{aviso}</span>}
    </div>
  );
}

// ---------------------------------------------------------------- NOTIFICAÇÕES (função enviar-notificacao)
type LangN = 'pt' | 'es' | 'en';
type TextosN = Record<LangN, { titulo: string; texto: string }>;
type Envio = { id: number; criado_em: string; publico: string; textos: TextosN; total: number; enviados: number };
const IDIOMAS_N: { k: LangN; nome: string }[] = [{ k: 'es', nome: 'Espanhol' }, { k: 'pt', nome: 'Português' }, { k: 'en', nome: 'Inglês' }];
const PUBLICOS_N = [
  { k: 'todos', nome: 'Todo mundo com o app' },
  { k: 'nao_estudou_hoje', nome: 'Só quem ainda não estudou hoje' },
];
async function chamarNotif<R>(corpo: Record<string, unknown>): Promise<R> {
  const { data, error } = await supabase.functions.invoke('enviar-notificacao', { body: corpo });
  if (error) {
    let det = error.message;
    try { const j = await (error as { context?: Response }).context?.json(); if (j?.error) det = j.error; } catch { /* */ }
    throw new Error(det);
  }
  return data as R;
}
function Notificacoes() {
  const vazio: TextosN = { es: { titulo: '', texto: '' }, pt: { titulo: '', texto: '' }, en: { titulo: '', texto: '' } };
  const [tx, setTx] = useState<TextosN>(vazio);
  const [lang, setLang] = useState<LangN>('es');
  const [publico, setPublico] = useState('todos');
  const [conta, setConta] = useState<{ total: number; pessoas: number; porIdioma: Record<string, number> } | null>(null);
  const [rodando, setRodando] = useState('');
  const [aviso, setAviso] = useState('');
  const [confirmar, setConfirmar] = useState(false);
  const [hist, setHist] = useState<Envio[]>([]);
  const carregarHist = useCallback(async () => {
    const { data } = await supabase.from('push_envios').select('*').order('criado_em', { ascending: false }).limit(20);
    setHist((data as Envio[]) || []);
  }, []);
  useEffect(() => { carregarHist(); }, [carregarHist]);
  useEffect(() => {
    setConta(null);
    chamarNotif<{ total: number; pessoas: number; porIdioma: Record<string, number> }>({ acao: 'contar', publico }).then(setConta).catch(() => setConta({ total: 0, pessoas: 0, porIdioma: {} }));
  }, [publico]);
  const mudar = (campo: 'titulo' | 'texto', v: string) => setTx((t) => ({ ...t, [lang]: { ...t[lang], [campo]: v } }));
  const completo = (l: LangN) => !!tx[l].titulo.trim() && !!tx[l].texto.trim();
  const algum = IDIOMAS_N.some((i) => completo(i.k));
  const faltam = IDIOMAS_N.filter((i) => !completo(i.k) && (conta?.porIdioma[i.k] || 0) > 0);
  const erroTxt = (e: string) => e === 'sem_chave' ? 'Falta a chave FCM_CONTA_SERVICO nos secrets do Supabase.' : e === 'sem_texto' ? 'Escreva título e texto em pelo menos um idioma.' : 'Não deu para enviar: ' + e;
  async function enviar(teste: boolean) {
    setConfirmar(false); setRodando(teste ? 'teste' : 'todos'); setAviso('');
    try {
      const r = await chamarNotif<{ enviados: number; total: number }>({ acao: 'enviar', publico: teste ? 'teste' : publico, textos: tx });
      setAviso(teste
        ? (r.total ? `Teste enviado para ${r.enviados} celular(es) seu(s).` : 'Seu usuário não tem nenhum celular com o app e o lembrete ligado.')
        : `Enviado para ${r.enviados} de ${r.total} celulares.`);
      carregarHist();
    } catch (e) { setAviso(erroTxt((e as Error).message)); }
    setRodando('');
  }
  const ex = tx[lang];
  const campo = { width: '100%', border: '1px solid #B5B1B1', borderRadius: 12, padding: '12px 14px', fontSize: 17, fontFamily: 'inherit', color: VINHO, background: '#FFFFFF' } as const;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 style={{ margin: 0, fontSize: 20 }}>Nova notificação</h2>
        <span style={{ fontSize: 15, color: CINZA }}>Cada pessoa recebe no idioma do app dela. Se faltar o texto naquele idioma, vai em espanhol.</span>
        <div role="tablist" aria-label="Idioma" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {IDIOMAS_N.map((i) => (
            <button key={i.k} role="tab" aria-selected={lang === i.k} onClick={() => setLang(i.k)}
              style={{ height: 40, padding: '0 16px', borderRadius: 99, fontWeight: 700, fontSize: 15, border: lang === i.k ? 0 : '1px solid #B5B1B1', background: lang === i.k ? VINHO : '#FFFFFF', color: lang === i.k ? '#FFFFFF' : VINHO }}>
              {i.nome}{completo(i.k) ? ' ✓' : ''}
            </button>
          ))}
        </div>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 700 }}>Título
          <input value={ex.titulo} maxLength={80} onChange={(e) => mudar('titulo', e.target.value)} placeholder={lang === 'pt' ? 'Ex.: Novidade no app!' : lang === 'en' ? 'E.g.: Something new in the app!' : 'Ej.: ¡Novedad en la app!'} style={campo} />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 700 }}>Texto
          <textarea value={ex.texto} maxLength={400} rows={3} onChange={(e) => mudar('texto', e.target.value)} style={{ ...campo, resize: 'vertical' }} />
        </label>
        {(ex.titulo || ex.texto) && (
          <div aria-label="Prévia" style={{ background: '#F0EFEF', borderRadius: 18, padding: 14, display: 'flex', gap: 12, alignItems: 'flex-start', maxWidth: 420 }}>
            <span style={{ width: 28, height: 28, borderRadius: 99, background: VERMELHO, flex: 'none' }} aria-hidden />
            <span style={{ minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 13, color: CINZA }}>Mi Nacionalidad · agora</span>
              <strong style={{ display: 'block', fontSize: 16 }}>{ex.titulo}</strong>
              <span style={{ display: 'block', fontSize: 15, color: CINZA, whiteSpace: 'pre-wrap' }}>{ex.texto}</span>
            </span>
          </div>
        )}
        <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <legend style={{ fontWeight: 700, marginBottom: 6 }}>Para quem</legend>
          {PUBLICOS_N.map((p) => (
            <label key={p.k} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 16 }}>
              <input type="radio" name="publico" checked={publico === p.k} onChange={() => setPublico(p.k)} style={{ width: 20, height: 20 }} />{p.nome}
            </label>
          ))}
          <span style={{ fontSize: 15, color: CINZA }}>
            {conta ? `${conta.total} celular(es) de ${conta.pessoas} pessoa(s)` + (Object.keys(conta.porIdioma).length ? ' · ' + Object.entries(conta.porIdioma).map(([l, n]) => `${l.toUpperCase()} ${n}`).join(', ') : '') : 'Contando…'}
          </span>
          {faltam.length > 0 && algum && <span style={{ fontSize: 15, color: '#8A5A00' }}>Sem texto em {faltam.map((i) => i.nome.toLowerCase()).join(' e ')}: essas pessoas recebem em espanhol (ou no idioma que tiver).</span>}
        </fieldset>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-line" disabled={!algum || !!rodando} onClick={() => enviar(true)}>{rodando === 'teste' ? 'Enviando…' : 'Mandar teste para mim'}</button>
          <button className="btn" disabled={!algum || !!rodando || !conta?.total} onClick={() => setConfirmar(true)} style={{ background: VERMELHO, color: '#FFFFFF' }}>
            {rodando === 'todos' ? 'Enviando…' : `Enviar para ${conta?.total ?? '…'} celular(es)`}
          </button>
        </div>
        {aviso && <div role="status" style={{ fontSize: 16, fontWeight: 600 }}>{aviso}</div>}
      </div>
      {confirmar && (
        <div className="folha-fundo" onClick={() => setConfirmar(false)}>
          <div className="folha" role="dialog" aria-modal="true" aria-label="Confirmar envio" onClick={(e) => e.stopPropagation()}>
            <strong style={{ fontSize: 19 }}>Enviar agora para {conta?.total} celular(es)?</strong>
            <span style={{ fontSize: 16, color: CINZA }}>Não dá para desfazer depois de enviado.</span>
            <button className="btn" onClick={() => enviar(false)} style={{ background: VERMELHO, color: '#FFFFFF' }}>Sim, enviar</button>
            <button className="btn btn-line" onClick={() => setConfirmar(false)}>Cancelar</button>
          </div>
        </div>
      )}
      <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <h2 style={{ margin: '0 0 6px', fontSize: 20 }}>Enviadas</h2>
        <span style={{ fontSize: 15, color: CINZA, marginBottom: 8 }}>O lembrete diário (19h de Madri) é automático e não aparece aqui.</span>
        {!hist.length && <span style={{ fontSize: 16 }}>Nenhuma ainda.</span>}
        {hist.map((h) => {
          const t = IDIOMAS_N.map((i) => h.textos?.[i.k]).find((x) => x?.titulo);
          return (
            <div key={h.id} style={{ padding: '12px 0', borderTop: '1px solid #F0EFEF', display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'space-between' }}>
              <span style={{ minWidth: 0, flex: '1 1 240px' }}>
                <strong style={{ display: 'block' }}>{t?.titulo}</strong>
                <span style={{ display: 'block', fontSize: 15, color: CINZA }}>{t?.texto}</span>
              </span>
              <span style={{ fontSize: 14, color: CINZA, textAlign: 'right' }}>
                {new Date(h.criado_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}<br />
                {h.publico === 'teste' ? 'Teste' : PUBLICOS_N.find((p) => p.k === h.publico)?.nome} · {h.enviados}/{h.total}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- ÁUDIO DAS PERGUNTAS (ElevenLabs)
// A função audio-perguntas guarda a chave do ElevenLabs; aqui só escolhemos a voz e mandamos gerar.
const AMOSTRAS = [1001, 1051, 2001, 4021, 5075];
const VOZ_PADRAO = 'alpXIGPlUYhuzzJnnaZB'; // Aurora - HolaNomad
const PREFIXO_PADRAO = '[Castilian Spanish accent from Madrid, Spain]';
type Saldo = { usados: number; limite: number; plano: string; renova: number | null };
type ResGerar = { id: number; ok: boolean; erro?: string; caracteres?: number };
async function chamarAudio<R>(corpo: Record<string, unknown>): Promise<R> {
  const { data, error } = await supabase.functions.invoke('audio-perguntas', { body: corpo });
  if (error) {
    let det = error.message;
    try { const j = await (error as { context?: Response }).context?.json(); if (j?.error) det = j.error + (j.detalhe ? `: ${j.detalhe}` : ''); } catch { /* */ }
    throw new Error(det);
  }
  return data as R;
}
function Audios() {
  const lembrar = (k: string, p: string) => { try { return localStorage.getItem('audio_' + k) || p; } catch { return p; } };
  const [voz, setVoz] = useState(lembrar('voz', VOZ_PADRAO));
  const [modelo, setModelo] = useState(lembrar('modelo', 'eleven_v4'));
  const [prefixo, setPrefixo] = useState(lembrar('prefixo', PREFIXO_PADRAO));
  const [saldo, setSaldo] = useState<Saldo | null>(null);
  const [prontas, setProntas] = useState<Set<number> | null>(null);
  const [aviso, setAviso] = useState('');
  const [rodando, setRodando] = useState('');
  const [prog, setProg] = useState({ feitas: 0, total: 0, falhas: [] as ResGerar[] });
  const [ver, setVer] = useState(Date.now());
  const parar = useMemo(() => ({ pedido: false }), []);
  useEffect(() => { try { localStorage.setItem('audio_voz', voz); localStorage.setItem('audio_modelo', modelo); localStorage.setItem('audio_prefixo', prefixo); } catch { /* */ } }, [voz, modelo, prefixo]);

  const carregar = useCallback(async () => {
    setAviso('');
    try {
      const [s, l] = await Promise.all([
        chamarAudio<Saldo>({ acao: 'saldo' }).catch((e) => { setAviso('Saldo: ' + e.message); return null; }),
        chamarAudio<{ arquivos: { nome: string }[] }>({ acao: 'listar', pasta: 'perguntas' }),
      ]);
      setSaldo(s);
      setProntas(new Set(l.arquivos.map((f) => parseInt(f.nome, 10)).filter((n) => BY[n])));
    } catch (e) { setAviso((e as Error).message === 'sem_chave' ? 'Falta guardar a chave ELEVENLABS_API_KEY nos secrets do Supabase.' : 'Erro: ' + (e as Error).message); }
  }, []);
  useEffect(() => { carregar(); }, [carregar]);

  const custo = (ids: number[]) => ids.reduce((t, id) => t + BY[id][1].length + (prefixo ? prefixo.length + 1 : 0), 0);
  async function gerar(ids: number[], pasta: 'amostras' | 'perguntas', rotulo: string) {
    parar.pedido = false; setRodando(rotulo); setAviso(''); setProg({ feitas: 0, total: ids.length, falhas: [] });
    const falhas: ResGerar[] = [];
    for (let i = 0; i < ids.length && !parar.pedido; i += 5) {
      const lote = ids.slice(i, i + 5).map((id) => ({ id, texto: BY[id][1] }));
      try {
        const r = await chamarAudio<{ resultados: ResGerar[] }>({ acao: 'gerar', pasta, voz: voz.trim(), modelo, prefixo: prefixo.trim(), itens: lote });
        r.resultados.forEach((x) => { if (!x.ok) falhas.push(x); });
        if (pasta === 'perguntas') setProntas((p) => { const n = new Set(p || []); r.resultados.forEach((x) => { if (x.ok) n.add(x.id); }); return n; });
      } catch (e) { lote.forEach((x) => falhas.push({ id: x.id, ok: false, erro: (e as Error).message })); if (falhas.length >= 15) break; }
      setProg({ feitas: Math.min(i + 5, ids.length), total: ids.length, falhas: [...falhas] });
    }
    setRodando(''); setVer(Date.now());
    setAviso(falhas.length ? `Terminou com ${falhas.length} falha(s). Pode clicar de novo para tentar só as que faltam.` : parar.pedido ? 'Parado.' : 'Pronto.');
    carregar();
  }
  const faltam = prontas ? QS.map((q) => q[0]).filter((id) => !prontas.has(id)) : [];
  const inp = { height: 44, borderRadius: 10, border: '1px solid #B5B1B1', padding: '0 12px', fontSize: 15, width: '100%' } as const;
  const livres = saldo ? saldo.limite - saldo.usados : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 20 }}>Saldo no ElevenLabs</h2>
        {saldo ? <span style={{ fontSize: 16 }}><b>{(saldo.limite - saldo.usados).toLocaleString('pt-BR')}</b> créditos livres de {saldo.limite.toLocaleString('pt-BR')} (plano {saldo.plano}){saldo.renova ? `, renova em ${new Date(saldo.renova * 1000).toLocaleDateString('pt-BR')}` : ''}.</span> : <span style={{ color: CINZA }}>{aviso ? '—' : 'Carregando…'}</span>}
        <span style={{ fontSize: 15, color: CINZA }}>As 300 perguntas custam cerca de {custo(QS.map((q) => q[0])).toLocaleString('pt-BR')} créditos (1 por letra, contando a marcação de sotaque).</span>
      </div>
      <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 20 }}>Voz</h2>
        <label style={{ fontSize: 14, fontWeight: 600 }}>ID da voz<input style={inp} value={voz} onChange={(e) => setVoz(e.target.value)} /></label>
        <label style={{ fontSize: 14, fontWeight: 600 }}>Modelo
          <select style={inp} value={modelo} onChange={(e) => setModelo(e.target.value)}>
            {['eleven_v4', 'eleven_v3', 'eleven_multilingual_v2', 'eleven_flash_v2_5'].map((m) => <option key={m}>{m}</option>)}
          </select>
        </label>
        <label style={{ fontSize: 14, fontWeight: 600 }}>Marcação antes do texto (em inglês)<input style={inp} value={prefixo} onChange={(e) => setPrefixo(e.target.value)} /></label>
        <span style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-line" disabled={!!rodando} onClick={() => gerar(AMOSTRAS, 'amostras', 'amostras')}>Gerar 5 amostras (~{custo(AMOSTRAS)} créditos)</button>
        </span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {AMOSTRAS.map((id) => (
            <div key={id} style={{ display: 'flex', flexDirection: 'column', gap: 4, borderTop: '1px solid #F0EFEF', paddingTop: 8 }}>
              <span lang="es" style={{ fontSize: 15 }}>{BY[id][1]}</span>
              <audio controls preload="none" src={`${urlAudio(id, 'amostras')}?v=${ver}`} style={{ width: '100%', maxWidth: 420 }} />
            </div>
          ))}
        </div>
      </div>
      <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 20 }}>No site</h2>
        <span style={{ fontSize: 16 }}>{prontas ? <><b>{prontas.size}</b> de {QS.length} perguntas já têm a voz nova. As outras usam a voz do navegador.</> : 'Carregando…'}</span>
        <span style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-maroon" disabled={!!rodando || !prontas || !faltam.length || (livres != null && livres < custo(faltam))} onClick={() => gerar(faltam, 'perguntas', 'faltam')}>
            Gerar as que faltam ({faltam.length}, ~{custo(faltam).toLocaleString('pt-BR')} créditos)
          </button>
          <button className="btn btn-line" disabled={!!rodando} onClick={() => { if (window.confirm('Refazer o áudio das 300 perguntas com a voz acima? Gasta créditos de novo.')) gerar(QS.map((q) => q[0]), 'perguntas', 'todas'); }}>Refazer todas</button>
          {rodando && <button className="btn btn-line" onClick={() => { parar.pedido = true; }}>Parar</button>}
        </span>
        {rodando && <span role="status" style={{ fontSize: 15, fontWeight: 600 }}>Gerando… {prog.feitas} de {prog.total}</span>}
        {prog.falhas.length > 0 && <span style={{ fontSize: 14, color: VERMELHO }}>Falharam: {prog.falhas.slice(0, 10).map((f) => `${f.id} (${f.erro})`).join('; ')}</span>}
      </div>
      {aviso && <span role="status" style={{ fontSize: 15, fontWeight: 600 }}>{aviso}</span>}
    </div>
  );
}

// ---------------------------------------------------------------- SEMANA, RETENÇÃO, AO VIVO, EXPORTAR
type Retencao = { semana: string; contas: number; respondeu: number; voltou: number; semana2: number; ativos: number };
type Evento = { tipo: 'conta' | 'prova' | 'lead' | 'estudo'; em: string; user_id: string | null; nome: string | null; nac: string | null; nota?: number; kind?: string; n?: number; acertos?: number };

function Semana({ serie }: { serie: Serie[] }) {
  const soma = (a: Serie[], k: keyof Omit<Serie, 'd'>) => a.reduce((x, y) => x + y[k], 0);
  const ult = serie.slice(-7), ant = serie.slice(-14, -7);
  const itens: [string, keyof Omit<Serie, 'd'>][] = [['Contas novas', 'novos'], ['Respostas', 'respostas'], ['Provas de treino', 'provas'], ['Dias-pessoa de estudo', 'ativos']];
  return (
    <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
        <h2 style={{ margin: 0, fontSize: 20 }}>Esta semana contra a anterior</h2>
        <span style={{ fontSize: 14, color: CINZA }}>Últimos 7 dias comparados com os 7 antes deles</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(170px, 100%), 1fr))', gap: 12 }}>
        {itens.map(([rot, k]) => {
          const a = soma(ult, k), b = soma(ant, k);
          const v = b ? Math.round(((a - b) / b) * 100) : null;
          const cor = v == null ? CINZA : v >= 0 ? VERDE : '#961B29';
          const mini = ult.map((x) => x[k]); const mx = Math.max(1, ...mini);
          return (
            <div key={k} style={{ background: '#FAF7F2', borderRadius: 14, padding: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: CINZA }}>{rot}</span>
              <span style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span className="gs" style={{ fontSize: 28, fontWeight: 700 }}>{a.toLocaleString('pt-BR')}</span>
                <span style={{ fontSize: 14, fontWeight: 700, color: cor }}>{v == null ? (a ? 'novo' : '–') : `${v >= 0 ? '▲' : '▼'} ${Math.abs(v)}%`}</span>
              </span>
              <span aria-hidden style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 26 }}>
                {mini.map((x, i) => <span key={i} style={{ flex: 1, height: `${Math.max(x ? 12 : 4, (x / mx) * 100)}%`, background: x ? VERMELHO : '#E2E0E0', borderRadius: 2 }} />)}
              </span>
              <span style={{ fontSize: 12, color: '#918B8B' }}>semana anterior: {b.toLocaleString('pt-BR')}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function RetencaoCard({ ret }: { ret: Retencao[] }) {
  const pct = (a: number, b: number) => (b ? Math.round((100 * a) / b) : 0);
  const tom = (v: number) => `rgba(31,138,76,${0.12 + 0.75 * (v / 100)})`;
  return (
    <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 10, overflowX: 'auto' }}>
      <h2 style={{ margin: 0, fontSize: 20 }}>Quem volta</h2>
      <span style={{ fontSize: 14, color: CINZA }}>Por semana de cadastro. Mostra se o treino vira hábito.</span>
      {ret.length === 0 ? <span style={{ color: CINZA }}>Sem cadastros nas últimas 12 semanas.</span> : (
        <table style={{ borderCollapse: 'separate', borderSpacing: 4, fontSize: 14, minWidth: 380 }}>
          <thead><tr style={{ color: CINZA, fontSize: 12, textAlign: 'left' }}><th>Semana</th><th>Contas</th><th>Treinou no 1º dia</th><th>Voltou outro dia</th><th>Voltou após 7 dias</th><th>Ativo agora</th></tr></thead>
          <tbody>
            {ret.map((x) => (
              <tr key={x.semana}>
                <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{data(x.semana)}</td>
                <td style={{ fontWeight: 700 }}>{x.contas}</td>
                {[x.respondeu, x.voltou, x.semana2, x.ativos].map((n, i) => {
                  const v = pct(n, x.contas);
                  return <td key={i} title={`${n} de ${x.contas}`} style={{ background: tom(v), borderRadius: 8, padding: '8px 10px', fontWeight: 700, color: v > 60 ? '#FFFFFF' : VINHO, textAlign: 'center' }}>{v}%</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function textoEvento(e: Evento) {
  const quem = e.nome || 'Alguém';
  if (e.tipo === 'conta') return { ico: '✨', txt: `${quem} criou uma conta` };
  if (e.tipo === 'prova') return { ico: (e.nota ?? 0) >= NOTA_PASSA ? '🎉' : '📝', txt: `${quem} fez a prova de treino e tirou ${e.nota} de 25` };
  if (e.tipo === 'lead') return { ico: '💬', txt: e.kind === 'ajuda' ? `${quem} pediu ajuda com a nacionalidade` : `${quem} deixou o contato` };
  return { ico: '📚', txt: `${quem} respondeu ${e.n} ${e.n === 1 ? 'pergunta' : 'perguntas'} (${e.n ? Math.round(((e.acertos || 0) / e.n) * 100) : 0}% de acerto)` };
}
function ListaEventos({ feed, abrir }: { feed: Evento[]; abrir: (id: string) => void }) {
  if (!feed.length) return <span style={{ color: CINZA }}>Nada ainda.</span>;
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {feed.map((e, i) => {
        const t = textoEvento(e);
        return (
          <button key={i} onClick={() => e.user_id && abrir(e.user_id)} disabled={!e.user_id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 4px', border: 0, borderBottom: '1px solid #F0EFEF', background: 'transparent', textAlign: 'left', color: VINHO, cursor: e.user_id ? 'pointer' : 'default' }}>
            <span aria-hidden style={{ fontSize: 20, width: 28, textAlign: 'center' }}>{t.ico}</span>
            {e.nac ? <Flag pos={posBandeira(e.nac)} /> : null}
            <span style={{ flex: 1, fontSize: 15 }}>{t.txt}</span>
            <span style={{ fontSize: 13, color: '#918B8B', whiteSpace: 'nowrap' }}>{quando(e.em)}</span>
          </button>
        );
      })}
    </div>
  );
}
function AoVivo({ feed, abrir }: { feed: Evento[]; abrir: (id: string) => void }) {
  const [tipo, setTipo] = useState<'todos' | Evento['tipo']>('todos');
  const tipos: [typeof tipo, string][] = [['todos', 'Tudo'], ['conta', 'Contas novas'], ['estudo', 'Estudo'], ['prova', 'Provas'], ['lead', 'Leads']];
  const lista = feed.filter((e) => tipo === 'todos' || e.tipo === tipo);
  return (
    <>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {tipos.map(([k, rot]) => (
          <button key={k} onClick={() => setTipo(k)} aria-pressed={tipo === k} style={{ height: 36, padding: '0 12px', borderRadius: 99, border: `1px solid ${tipo === k ? VINHO : '#E2E0E0'}`, background: tipo === k ? VINHO : '#FFFFFF', color: tipo === k ? '#FFFFFF' : VINHO, fontSize: 14, fontWeight: 600 }}>{rot}</button>
        ))}
      </div>
      <div style={card}><ListaEventos feed={lista} abrir={abrir} /></div>
      <span style={{ fontSize: 14, color: CINZA }}>Atualiza sozinho a cada minuto. O estudo aparece agrupado por pessoa e dia.</span>
    </>
  );
}

function baixarCsv(nome: string, linhas: (string | number | null | undefined)[][]) {
  const esc = (v: string | number | null | undefined) => { const t = v == null ? '' : String(v); return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  // Ponto e vírgula e BOM: o Excel em português e espanhol abre com acentos e colunas certas
  const csv = '\uFEFF' + linhas.map((l) => l.map(esc).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function Exportar({ r, pessoas, leads, ret }: { r: Resumo; pessoas: Pessoa[]; leads: Lead[]; ret: Retencao[] }) {
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
  const [perg, setPerg] = useState<{ id: number; tentativas: number; acerto: number }[] | null>(null);
  useEffect(() => { supabase.rpc('admin_perguntas', { p_minimo: 1 }).then(({ data: d }) => setPerg((d as typeof perg) || [])); }, []);
  const opcoes: { titulo: string; texto: string; n: number | null; baixar: () => void }[] = [
    { titulo: 'Pessoas', texto: 'Uma linha por conta: país, idioma, data da prova, respostas, acerto, provas, notas e situação do lead.', n: pessoas.length,
      baixar: () => baixarCsv(`minacionalidad-pessoas-${hoje}.csv`, [['nome', 'email', 'pais', 'idioma', 'conta_criada', 'ultima_atividade', 'data_prova', 'perguntas_vistas', 'respostas', 'acerto_%', 'provas', 'ultima_nota', 'melhor_nota', 'lead', 'whatsapp'],
        ...pessoas.map((p) => [p.nome, p.email, p.nacionalidade ? nomePais(p.nacionalidade, 'pt') : '', p.idioma, p.created_at?.slice(0, 10), p.ultima_atividade?.slice(0, 10), p.data_prova, p.vistas, p.respostas, p.acerto, p.provas, p.ultima_nota, p.melhor_nota, p.lead_status ? STATUS[p.lead_status].rotulo : '', p.whatsapp])]) },
    { titulo: 'Leads', texto: 'Contatos com WhatsApp, tempo na Espanha, DELE, nota e situação.', n: leads.length,
      baixar: () => baixarCsv(`minacionalidad-leads-${hoje}.csv`, [['data', 'tipo', 'nome', 'whatsapp', 'email', 'pais', 'tempo_espanha', 'dele', 'nota', 'idioma', 'situacao', 'anotacao'],
        ...leads.map((l) => [l.created_at.slice(0, 10), l.kind, l.nome, l.whatsapp, l.email || l.email_conta, l.nacionalidade ? nomePais(l.nacionalidade, 'pt') : '', l.tempo_espanha, l.dele, l.nota, l.idioma, STATUS[l.status]?.rotulo, l.anotacao])]) },
    { titulo: 'Dia a dia (30 dias)', texto: 'Contas novas, pessoas ativas, respostas e provas por dia.', n: r.serie.length,
      baixar: () => baixarCsv(`minacionalidad-diario-${hoje}.csv`, [['dia', 'contas_novas', 'pessoas_ativas', 'respostas', 'provas'], ...r.serie.map((x) => [x.d, x.novos, x.ativos, x.respostas, x.provas])]) },
    { titulo: 'Perguntas', texto: 'Cada pergunta com assunto, resposta certa, número de respostas e taxa de acerto.', n: perg ? perg.length : null,
      baixar: () => baixarCsv(`minacionalidad-perguntas-${hoje}.csv`, [['id', 'assunto', 'pergunta', 'resposta_certa', 'respostas', 'acerto_%'],
        ...(perg || []).map((q) => { const x = BY[q.id]; return [q.id, T.find((t) => t.n === Math.floor(q.id / 1000))?.curto.pt, x?.[1], x ? x[2][x[3]] : '', q.tentativas, q.acerto]; })]) },
    { titulo: 'Retenção', texto: 'Por semana de cadastro: quem treinou no 1º dia, voltou e segue ativo.', n: ret.length,
      baixar: () => baixarCsv(`minacionalidad-retencao-${hoje}.csv`, [['semana', 'contas', 'treinou_1o_dia', 'voltou_outro_dia', 'voltou_apos_7_dias', 'ativo_ultimos_7_dias'], ...ret.map((x) => [x.semana, x.contas, x.respondeu, x.voltou, x.semana2, x.ativos])]) },
  ];
  return (
    <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))' }}>
      {opcoes.map((o) => (
        <div key={o.titulo} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><h2 style={{ margin: 0, fontSize: 20 }}>{o.titulo}</h2><span style={{ fontSize: 14, color: CINZA }}>{o.n == null ? 'carregando…' : `${o.n} ${o.n === 1 ? 'linha' : 'linhas'}`}</span></span>
          <span style={{ fontSize: 15, color: CINZA, flex: 1 }}>{o.texto}</span>
          <button className="btn btn-maroon" onClick={o.baixar} disabled={!o.n} style={{ height: 46, fontSize: 15 }}>Baixar planilha (.csv)</button>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- PEDIDOS DE EXCLUSÃO (página pública /eliminar-cuenta)
type PedidoExclusao = { id: number; email: string; motivo: string | null; idioma: string | null; status: 'novo' | 'feito' | 'descartado'; created_at: string; resolvido_em: string | null; tem_conta: boolean; leads: number };
const ASSUNTO_EXCLUSAO: Record<string, [string, string]> = {
  es: ['Confirmar eliminación de tu cuenta de Mi Nacionalidad', 'Hola:\n\nHemos recibido una solicitud para eliminar la cuenta de Mi Nacionalidad asociada a este e-mail. Para confirmar que la solicitud es tuya, responde a este mensaje con un "Sí".\n\nSi no la has hecho tú, ignora este mensaje.\n\nGracias,\nMi Nacionalidad'],
  pt: ['Confirmar exclusão da sua conta no Mi Nacionalidad', 'Olá!\n\nRecebemos um pedido para excluir a conta do Mi Nacionalidad ligada a este e-mail. Para confirmar que o pedido é seu, responda a esta mensagem com um "Sim".\n\nSe não foi você, ignore esta mensagem.\n\nObrigado,\nMi Nacionalidad'],
  en: ['Confirm deletion of your Mi Nacionalidad account', 'Hello,\n\nWe received a request to delete the Mi Nacionalidad account linked to this email. To confirm the request is yours, reply to this message with "Yes".\n\nIf you did not make it, please ignore this message.\n\nThanks,\nMi Nacionalidad'],
};
function Exclusoes({ lista, erro, mudou }: { lista: PedidoExclusao[] | null; erro: string; mudou: () => void }) {
  const [confirmar, setConfirmar] = useState<number | null>(null);
  const [ocupado, setOcupado] = useState<number | null>(null);
  const [aviso, setAviso] = useState('');
  const data = (d: string) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'Europe/Madrid', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(d));
  const rodar = async (p: PedidoExclusao, acao: 'excluir' | 'descartado' | 'novo') => {
    setOcupado(p.id); setAviso('');
    const { error } = acao === 'excluir'
      ? await supabase.rpc('admin_executar_exclusao', { p_id: p.id })
      : await supabase.rpc('admin_pedido_exclusao_status', { p_id: p.id, p_status: acao });
    setOcupado(null); setConfirmar(null);
    if (error) setAviso('Não deu para salvar: ' + error.message);
    else { setAviso(acao === 'excluir' ? `Conta de ${p.email} excluída.` : 'Salvo.'); mudou(); }
  };
  const email = (p: PedidoExclusao) => {
    const [assunto, corpo] = ASSUNTO_EXCLUSAO[p.idioma || 'es'] || ASSUNTO_EXCLUSAO.es;
    return `mailto:${p.email}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`;
  };
  const status = { novo: ['Novo', '#FCE7E9', '#961B29'], feito: ['Excluída', '#E3F3E9', VERDE], descartado: ['Descartado', '#F0EFEF', CINZA] } as const;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ ...card, fontSize: 15, color: CINZA, lineHeight: 1.6 }}>
        Como fazer: 1) clique em <strong>Pedir confirmação</strong> (abre um e-mail pronto para a pessoa, no idioma dela); 2) quando ela responder que sim, clique em <strong>Excluir conta</strong>.
        Isso apaga login, perfil, respostas, provas e pedidos de ajuda desse e-mail. O prazo prometido na página é de até 30 dias. Pedido estranho ou de quem não tem conta: <strong>Descartar</strong>.
      </div>
      {erro && <div style={{ ...card, fontSize: 16 }}>{erro}</div>}
      {!lista && !erro && <div style={{ ...card, fontSize: 16 }}>Carregando…</div>}
      {lista && !lista.length && <div style={{ ...card, fontSize: 16 }}>Nenhum pedido de exclusão até agora.</div>}
      {aviso && <span role="status" style={{ fontSize: 15, fontWeight: 600 }}>{aviso}</span>}
      {(lista || []).map((p) => (
        <div key={p.id} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 17, wordBreak: 'break-all' }}>{p.email}</strong>
            <Pill bg={status[p.status][1]} cor={status[p.status][2]}>{status[p.status][0]}</Pill>
            <span style={{ fontSize: 14, color: CINZA }}>{data(p.created_at)} · {(p.idioma || 'es').toUpperCase()}</span>
          </div>
          <span style={{ fontSize: 15, color: CINZA }}>
            {p.tem_conta ? 'Tem conta no site.' : 'Nenhuma conta com esse e-mail.'}{p.leads ? ` ${p.leads} pedido(s) de ajuda com esse e-mail.` : ''}
            {p.resolvido_em ? ` Resolvido em ${data(p.resolvido_em)}.` : ''}
          </span>
          {p.motivo && <span style={{ fontSize: 15, background: '#FAF7F8', borderRadius: 12, padding: '10px 12px' }}>Motivo: {p.motivo}</span>}
          {p.status === 'novo' && (confirmar === p.id ? (
            <span style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', background: '#FBE7E5', borderRadius: 14, padding: '10px 12px' }}>
              <span style={{ fontWeight: 600, color: '#961B29' }}>Excluir de vez a conta e os dados de {p.email}? Não dá para desfazer.</span>
              <button className="btn" disabled={ocupado === p.id} onClick={() => rodar(p, 'excluir')} style={{ height: 42, background: '#961B29', color: '#FFFFFF' }}>Sim, excluir</button>
              <button className="btn btn-line" onClick={() => setConfirmar(null)} style={{ height: 42 }}>Cancelar</button>
            </span>
          ) : (
            <span style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <a className="btn btn-line" href={email(p)} style={{ height: 42 }}>Pedir confirmação</a>
              <button className="btn" disabled={ocupado === p.id} onClick={() => setConfirmar(p.id)} style={{ height: 42, background: '#961B29', color: '#FFFFFF' }}>Excluir conta</button>
              <button className="btn btn-line" disabled={ocupado === p.id} onClick={() => rodar(p, 'descartado')} style={{ height: 42 }}>Descartar</button>
            </span>
          ))}
          {p.status === 'descartado' && <button className="btn btn-line" onClick={() => rodar(p, 'novo')} style={{ height: 40, alignSelf: 'flex-start' }}>Reabrir</button>}
        </div>
      ))}
    </div>
  );
}
