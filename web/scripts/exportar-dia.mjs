// Copia as perguntas (id + enunciado) e as datas especiais para a função lembrete-diario,
// que manda a pergunta do dia como notificação. Rodar depois de mudar perguntas.json ou datas.json:
//   node web/scripts/exportar-dia.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const raiz = new URL('../../', import.meta.url);
const perguntas = JSON.parse(readFileSync(new URL('web/src/data/perguntas.json', raiz)));
const datas = JSON.parse(readFileSync(new URL('web/src/data/datas.json', raiz)));
const dia = { perguntas: perguntas.map((q) => [q[0], q[1]]), datas };
writeFileSync(new URL('supabase/functions/lembrete-diario/dia.json', raiz), JSON.stringify(dia) + '\n');
console.log('ok', dia.perguntas.length, 'perguntas,', Object.keys(datas).length, 'datas');
