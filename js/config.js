/* ===========================================================
   Configuração do Supabase
   -----------------------------------------------------------
   Substitua pelos dados do seu projeto Supabase.
   1, crie um projeto em https://supabase.com
   2, em SQL Editor, rode o script abaixo,

   create table if not exists cled_events (
     id text primary key,
     date text not null,
     title text not null,
     description text,
     category text not null default 'org',
     updated_at timestamptz default now()
   );

   alter table cled_events enable row level security;
   create policy "leitura publica" on cled_events for select using (true);
   create policy "escrita publica" on cled_events for insert with check (true);
   create policy "atualizacao publica" on cled_events for update using (true);
   create policy "delecao publica" on cled_events for delete using (true);

   3, copie a URL do projeto e a anon key em Settings, API
   =========================================================== */

window.CLED_CONFIG = {
  SUPABASE_URL: 'https://jtphqzsmoejocphjlebq.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp0cGhxenNtb2Vqb2NwaGpsZWJxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgyODE5NzAsImV4cCI6MjA5Mzg1Nzk3MH0.pBoRlaUKXVp6NubFULyOZHB4CVBf5Buma2It1ifbUpo',
  TABLE: 'cled_events',
  EVENT_START: '2026-05-27T09:00:00-03:00'
};
