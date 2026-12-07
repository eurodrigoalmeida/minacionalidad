-- Áudio das perguntas (voz do ElevenLabs): bucket público só para leitura.
-- Quem grava é a função audio-perguntas (com a chave de serviço), nunca o navegador.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('audios', 'audios', true, 2097152, array['audio/mpeg'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
