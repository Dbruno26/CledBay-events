# Cled Calendário, Cledbay

Site oficial do cronograma do projeto **Cledbay** para o Desafio Liga Jovem, com calendário interativo, modo escuro, animações suaves e integração com Supabase.

## Estrutura

```
cledbay-calendar/
├── index.html
├── vercel.json
├── css/styles.css
├── js/
│   ├── config.js     <- Suas chaves do Supabase
│   └── app.js
├── assets/cledbay-logo.png
└── fonts/Eina-02-Regular-Italic.otf
```

## Como configurar o Supabase, em 3 passos

1. Crie um projeto gratuito em [https://supabase.com](https://supabase.com).
2. No painel, vá em **SQL Editor** e rode o script abaixo para criar a tabela:

```sql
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
```

3. Em **Settings, API**, copie a **URL do projeto** e a **anon key**, e cole em `js/config.js`:

```js
window.CLED_CONFIG = {
  SUPABASE_URL: 'https://xxxx.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGci...',
  TABLE: 'cled_events',
  EVENT_START: '2026-05-27T09:00:00-03:00'
};
```

Sem configurar o Supabase, o site funciona normalmente em **modo local**, salvando no navegador.

## Como subir online na Vercel

1. Crie uma conta em [https://vercel.com](https://vercel.com).
2. Faça login com GitHub e suba esta pasta como repositório, ou arraste a pasta direto no painel da Vercel pelo botão **Add New, Project**.
3. A Vercel detecta os arquivos estáticos e publica automaticamente. Em poucos segundos você recebe um link `https://cledbay-calendar.vercel.app`.

Alternativa via CLI:

```bash
npm i -g vercel
cd cledbay-calendar
vercel --prod
```

## Funcionalidades

- Animação **Cled, Calendário** no topo, com letras se separando para revelar a palavra completa.
- Modo **claro e escuro**, com botão no header e detecção automática do tema do sistema.
- **Contagem regressiva** para o início do evento.
- **Calendário interativo** mensal com pílulas coloridas por categoria.
- Botão **Editar** para abrir, modificar ou remover marcos diretamente nas células.
- Botão **Salvar** que envia tudo para a nuvem via Supabase.
- **Reveal on scroll**, transições suaves, micro animações no header e cards.
- Design totalmente **responsivo**, otimizado para celular.

## Etapas do projeto

1. Organização, 9 a 26 de maio.
2. Inscrições, até 28 de maio.
3. Evento Cledbay, 27 a 29 presencial ou 29 a 31 online.
4. Pesquisa concluída, 1º de junho.
5. Refinamento do roteiro, 1 a 7 de junho.
6. Projeto escrito, 10 de junho.
7. Gravação, 8 a 10 de junho.
8. Edição, 11 a 15 de junho.
9. Entrega do vídeo, 16 de junho.
