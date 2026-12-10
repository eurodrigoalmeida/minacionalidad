import { describe, expect, it } from 'vitest';
import datas from './data/datas.json';
import { BY } from './logic';

describe('datas especiais da pergunta do dia', () => {
  it('cada data aponta para uma pergunta que existe e tem texto nos 3 idiomas', () => {
    for (const [k, d] of Object.entries(datas as Record<string, { id: number; pt: string; es: string; en: string }>)) {
      expect(k).toMatch(/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/);
      expect(BY[d.id], k).toBeTruthy();
      expect(d.pt && d.es && d.en, k).toBeTruthy();
    }
  });
});

describe('cópia para a função lembrete-diario', () => {
  it('está igual ao site (senão rode node web/scripts/exportar-dia.mjs)', async () => {
    const dia = (await import('../../supabase/functions/lembrete-diario/dia.json')).default as { perguntas: [number, string][]; datas: unknown };
    const { QS } = await import('./logic');
    expect(dia.perguntas).toEqual(QS.map((q) => [q[0], q[1]]));
    expect(dia.datas).toEqual(datas);
  });
});
