# Mi Nacionalidad

Treino grátis para a prova CCSE da nacionalidade espanhola.

- `web/`: plataforma web (Vite + React + TypeScript).
- `supabase/`: banco (migrations) e funções do projeto Supabase `MiNacionalidad` (ref `qfnmjoxzxuojgqgqslxo`).

## Rodar no computador

```bash
cd web
cp .env.example .env.local   # e preencha a chave pública
npm install
npm run dev                  # abre em http://localhost:5173
```

## Publicar (Vercel)

Importar o repositório na Vercel com a pasta raiz `web`, e cadastrar as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`.
