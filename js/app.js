/* ===========================================================
   Cled Calendário, lógica principal
   - Animação Cled, Calendário no header
   - Tema claro e escuro
   - Calendário interativo, editável
   - Persistência local + Supabase
   - Contagem regressiva para o evento
   - Reveal on scroll, menu mobile
   =========================================================== */

(() => {
  'use strict';

  // ====== CONFIG ======
  const CFG = window.CLED_CONFIG || {};
  const STORAGE_KEY = 'cled_events_v1';
  const THEME_KEY = 'cled_theme';

  // Eventos padrão do projeto
  const DEFAULT_EVENTS = [
    // Maio, organização e inscrições
    { id: 'org-start', date: '2026-05-09', title: 'Início da organização', description: 'Estruturação do projeto e abertura do planejamento.', category: 'org' },
    { id: 'org-mid', date: '2026-05-16', title: 'Checkpoint de organização', description: 'Revisão de tarefas e ajustes no plano.', category: 'org' },
    { id: 'ins-final', date: '2026-05-28', title: 'Último dia de inscrição', description: 'Encerramento das inscrições para o evento Cledbay.', category: 'ins' },

    // Evento, modalidade presencial
    { id: 'evt-pres-1', date: '2026-05-27', title: 'Evento presencial, dia 1', description: 'Abertura, palestras e dinâmicas iniciais.', category: 'evt' },
    { id: 'evt-pres-2', date: '2026-05-28', title: 'Evento presencial, dia 2', description: 'Oficinas práticas e networking.', category: 'evt' },
    { id: 'evt-pres-3', date: '2026-05-29', title: 'Evento presencial, dia 3', description: 'Encerramento, pitches e premiação.', category: 'evt' },

    // Evento, modalidade online
    { id: 'evt-on-1', date: '2026-05-29', title: 'Evento online, dia 1', description: 'Transmissão de abertura e mesa redonda.', category: 'evt' },
    { id: 'evt-on-2', date: '2026-05-30', title: 'Evento online, dia 2', description: 'Workshops ao vivo e mentorias.', category: 'evt' },
    { id: 'evt-on-3', date: '2026-05-31', title: 'Evento online, dia 3', description: 'Encerramento virtual e certificados.', category: 'evt' },

    // Junho, pesquisa, projeto, gravação, edição
    { id: 'res-done', date: '2026-06-01', title: 'Pesquisa concluída', description: 'Dados em mãos para refinamento do roteiro.', category: 'res' },
    { id: 'res-week', date: '2026-06-03', title: 'Análise da pesquisa', description: 'Refinamento do roteiro com dados coletados.', category: 'res' },
    { id: 'rec-1', date: '2026-06-08', title: 'Gravação, dia 1', description: 'Captação inicial do material audiovisual.', category: 'vid' },
    { id: 'rec-2', date: '2026-06-09', title: 'Gravação, dia 2', description: 'Continuação das captações.', category: 'vid' },
    { id: 'rec-3', date: '2026-06-10', title: 'Gravação, dia 3 + projeto escrito', description: 'Encerramento das gravações e entrega do projeto escrito.', category: 'doc' },
    { id: 'edit-1', date: '2026-06-11', title: 'Edição, início', description: 'Pós-produção do vídeo, montagem.', category: 'vid' },
    { id: 'edit-2', date: '2026-06-13', title: 'Edição, refinamento', description: 'Ajustes finos e correções.', category: 'vid' },
    { id: 'edit-3', date: '2026-06-15', title: 'Edição, finalização', description: 'Exportação e revisão final do vídeo.', category: 'vid' },
    { id: 'video-deliver', date: '2026-06-16', title: 'Entrega do vídeo', description: 'Marco oficial do Desafio Liga Jovem.', category: 'doc' }
  ];

  // ====== ESTADO ======
  let supabase = null;
  let events = [];
  let viewMonth, viewYear;
  let editing = false;
  let modalDate = null;

  // ====== HELPERS ======
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const fmtDate = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const monthName = (m) => [
    'Janeiro','Fevereiro','Março','Abril','Maio','Junho',
    'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'
  ][m];

  const toast = (msg, type = '') => {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    if (type) t.dataset.type = type;
    clearTimeout(t._t);
    t._t = setTimeout(() => t.classList.remove('show'), 2400);
  };

  const uid = () => 'ev-' + Math.random().toString(36).slice(2, 9);

  // ====== TEMA ======
  function initTheme(){
    const saved = localStorage.getItem(THEME_KEY);
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = saved || (prefersDark ? 'dark' : 'light');
    document.body.dataset.theme = theme;
    $('#themeToggle').addEventListener('click', () => {
      const cur = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
      document.body.dataset.theme = cur;
      localStorage.setItem(THEME_KEY, cur);
    });
  }

  // ====== ANIMAÇÃO CLED -> CALENDÁRIO ======
  // C, L, E, D são compartilhadas. Outras letras de "alendário" surgem entre elas.
  function initBrandAnimation(){
    const el = $('#brandWord');
    // Plano: Cled visível, ao animar, intercalamos as letras extras
    // Cled       => C  L  E  D
    // Calendário => C a L e n D á r i o    (Cuidado: ordem)
    // Vamos usar a sequência de letras: [C][a][l][e][n][d][á][r][i][o]
    // letras compartilhadas (em maiúsculo na exibição inicial): C, L, E, D
    const letters = [
      { ch: 'C', shared: true,  index: 0 },
      { ch: 'a', shared: false },
      { ch: 'l', shared: true,  index: 1 },
      { ch: 'e', shared: true,  index: 2 },
      { ch: 'n', shared: false },
      { ch: 'd', shared: true,  index: 3 },
      { ch: 'á', shared: false },
      { ch: 'r', shared: false },
      { ch: 'i', shared: false },
      { ch: 'o', shared: false }
    ];

    el.innerHTML = '';
    letters.forEach((L, i) => {
      const span = document.createElement('span');
      span.className = 'ltr' + (L.shared ? ' shared' : ' fill');
      span.textContent = L.ch;
      span.style.transitionDelay = (i * 35) + 'ms';
      el.appendChild(span);
    });

    // Ciclo: Cled (3s) -> Calendário (3s) -> repete
    const cycle = () => {
      el.classList.add('open');
      // Quando aberto, mostra todas as letras na forma "Calendário", ajusta as compartilhadas para minúsculas (exceto a primeira)
      el.querySelectorAll('.ltr.shared').forEach((s, idx) => {
        if (idx > 0) s.textContent = s.textContent.toLowerCase();
      });
      setTimeout(() => {
        el.classList.remove('open');
        // Volta para Cled, com apenas C maiúsculo
        el.querySelectorAll('.ltr.shared').forEach((s, idx) => {
          const orig = ['C','l','e','d'][idx] || s.textContent;
          s.textContent = orig;
        });
      }, 3200);
    };

    setTimeout(cycle, 1200);
    setInterval(cycle, 6500);

    // Hover, abre manualmente
    el.parentElement.addEventListener('mouseenter', () => {
      el.classList.add('open');
      el.querySelectorAll('.ltr.shared').forEach((s, idx) => {
        if (idx > 0) s.textContent = s.textContent.toLowerCase();
      });
    });
    el.parentElement.addEventListener('mouseleave', () => {
      el.classList.remove('open');
      el.querySelectorAll('.ltr.shared').forEach((s, idx) => {
        s.textContent = ['C','l','e','d'][idx];
      });
    });
  }

  // ====== MENU MOBILE ======
  function initMenu(){
    const btn = $('#menuBtn');
    const nav = $('#mobileNav');
    btn.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    });
    $$('#mobileNav a').forEach(a => a.addEventListener('click', () => {
      nav.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    }));
  }

  // ====== REVEAL ON SCROLL ======
  function initReveal(){
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });
    $$('.reveal').forEach(el => io.observe(el));
  }

  // ====== CONTAGEM REGRESSIVA ======
  function initCountdown(){
    const target = new Date(CFG.EVENT_START || '2026-05-27T09:00:00-03:00').getTime();
    const tick = () => {
      const now = Date.now();
      let diff = Math.max(0, target - now);
      const d = Math.floor(diff / 86400000); diff -= d * 86400000;
      const h = Math.floor(diff / 3600000);  diff -= h * 3600000;
      const m = Math.floor(diff / 60000);    diff -= m * 60000;
      const s = Math.floor(diff / 1000);
      $('#cdDays').textContent = String(d).padStart(2, '0');
      $('#cdHours').textContent = String(h).padStart(2, '0');
      $('#cdMin').textContent = String(m).padStart(2, '0');
      $('#cdSec').textContent = String(s).padStart(2, '0');
    };
    tick(); setInterval(tick, 1000);
  }

  // ====== SUPABASE ======
  function initSupabase(){
    const status = $('#dbStatus');
    if (!CFG.SUPABASE_URL || CFG.SUPABASE_URL.includes('SEU-PROJETO')) {
      status.textContent = 'Sincronização, modo local ativo';
      return null;
    }
    try{
      supabase = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
      status.textContent = 'Sincronização, conectado';
      status.classList.add('ok');
      return supabase;
    }catch(e){
      console.error(e);
      status.textContent = 'Sincronização, indisponível';
      status.classList.add('err');
      return null;
    }
  }

  async function loadEvents(){
    // 1, tenta Supabase
    if (supabase) {
      try{
        const { data, error } = await supabase.from(CFG.TABLE).select('*');
        if (!error && data && data.length){
          events = data.map(d => ({
            id: d.id, date: d.date, title: d.title,
            description: d.description || '', category: d.category || 'org'
          }));
          localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
          return;
        }
        // Se vazio, sobe os defaults
        if (!error && (!data || !data.length)) {
          events = [...DEFAULT_EVENTS];
          await pushAll();
          return;
        }
      }catch(e){ console.warn('Supabase falhou, usando local', e); }
    }
    // 2, localStorage
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw){
      try{ events = JSON.parse(raw); return; }catch(e){}
    }
    // 3, defaults
    events = [...DEFAULT_EVENTS];
    saveLocal();
  }

  async function pushAll(){
    if (!supabase) return;
    try{
      await supabase.from(CFG.TABLE).delete().neq('id', '___none___');
      const rows = events.map(e => ({
        id: e.id, date: e.date, title: e.title,
        description: e.description || '', category: e.category || 'org'
      }));
      if (rows.length) await supabase.from(CFG.TABLE).insert(rows);
    }catch(e){ console.warn(e); }
  }

  function saveLocal(){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  }

  async function upsertEvent(ev){
    const idx = events.findIndex(e => e.id === ev.id);
    if (idx >= 0) events[idx] = ev; else events.push(ev);
    saveLocal();
    if (supabase){
      try{ await supabase.from(CFG.TABLE).upsert(ev); }catch(e){ console.warn(e); }
    }
  }

  async function removeEvent(id){
    events = events.filter(e => e.id !== id);
    saveLocal();
    if (supabase){
      try{ await supabase.from(CFG.TABLE).delete().eq('id', id); }catch(e){ console.warn(e); }
    }
  }

  // ====== CALENDÁRIO ======
  function renderCalendar(){
    const grid = $('#calGrid');
    grid.innerHTML = '';
    $('#monthLabel').textContent = `${monthName(viewMonth)} ${viewYear}`;

    const first = new Date(viewYear, viewMonth, 1);
    const startDow = first.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevDays = new Date(viewYear, viewMonth, 0).getDate();
    const today = new Date(); today.setHours(0,0,0,0);

    // Células do mês anterior
    for (let i = startDow - 1; i >= 0; i--){
      const dayNum = prevDays - i;
      const d = new Date(viewYear, viewMonth - 1, dayNum);
      grid.appendChild(buildCell(d, true));
    }
    // Mês atual
    for (let day = 1; day <= daysInMonth; day++){
      const d = new Date(viewYear, viewMonth, day);
      grid.appendChild(buildCell(d, false, today));
    }
    // Mês seguinte para preencher 6 linhas
    const total = grid.children.length;
    const need = (total <= 35 ? 35 : 42) - total;
    for (let i = 1; i <= need; i++){
      const d = new Date(viewYear, viewMonth + 1, i);
      grid.appendChild(buildCell(d, true));
    }
  }

  function buildCell(d, outside, today){
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'cal-cell' + (outside ? ' outside' : '');
    if (today && d.getTime() === today.getTime()) cell.classList.add('today');
    cell.dataset.date = fmtDate(d);

    const num = document.createElement('span');
    num.className = 'num';
    num.textContent = d.getDate();
    cell.appendChild(num);

    const pills = document.createElement('span');
    pills.className = 'pills';
    const evs = events.filter(e => e.date === fmtDate(d));
    evs.slice(0, 3).forEach(ev => {
      const p = document.createElement('span');
      p.className = 'pill ' + ev.category;
      p.textContent = ev.title;
      pills.appendChild(p);
    });
    if (evs.length > 3){
      const more = document.createElement('span');
      more.className = 'pill';
      more.textContent = '+' + (evs.length - 3);
      pills.appendChild(more);
    }
    cell.appendChild(pills);

    cell.addEventListener('click', () => openModal(fmtDate(d)));
    return cell;
  }

  // ====== MODAL ======
  function openModal(dateStr){
    modalDate = dateStr;
    const evs = events.filter(e => e.date === dateStr);
    const ev = evs[0];

    $('#modalDate').textContent = formatHumanDate(dateStr) + (evs.length > 1 ? ` , ${evs.length} marcos` : '');
    $('#evTitle').value = ev?.title || '';
    $('#evDesc').value = ev?.description || '';
    $('#evCat').value = ev?.category || 'org';

    // Habilita inputs apenas no modo edição
    const ro = !editing;
    $('#evTitle').readOnly = ro;
    $('#evDesc').readOnly = ro;
    $('#evCat').disabled = ro;
    $('#saveEvent').style.display = ro ? 'none' : '';
    $('#delEvent').style.display = (ro || !ev) ? 'none' : '';

    // Guarda referência ao evento atual no dataset
    $('#dayModal').dataset.eventId = ev?.id || '';
    $('#dayModal').classList.add('open');
    $('#dayModal').setAttribute('aria-hidden', 'false');
  }

  function closeModal(){
    $('#dayModal').classList.remove('open');
    $('#dayModal').setAttribute('aria-hidden', 'true');
  }

  function formatHumanDate(s){
    const [y,m,d] = s.split('-').map(Number);
    const date = new Date(y, m-1, d);
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  // ====== CONTROLES ======
  function initControls(){
    $('#prevMonth').addEventListener('click', () => {
      viewMonth--;
      if (viewMonth < 0){ viewMonth = 11; viewYear--; }
      renderCalendar();
    });
    $('#nextMonth').addEventListener('click', () => {
      viewMonth++;
      if (viewMonth > 11){ viewMonth = 0; viewYear++; }
      renderCalendar();
    });
    $('#todayBtn').addEventListener('click', () => {
      const t = new Date();
      viewMonth = t.getMonth();
      viewYear = t.getFullYear();
      renderCalendar();
    });
    $('#editToggle').addEventListener('click', () => {
      editing = !editing;
      $('#editToggle').textContent = editing ? 'Concluir edição' : 'Editar';
      toast(editing ? 'Modo edição ativado' : 'Edição encerrada');
    });
    $('#saveCloud').addEventListener('click', async () => {
      saveLocal();
      if (supabase){
        await pushAll();
        toast('Dados enviados para a nuvem');
      } else {
        toast('Salvo localmente, configure o Supabase para nuvem');
      }
    });

    $('#closeModal').addEventListener('click', closeModal);
    $('#dayModal').addEventListener('click', (e) => {
      if (e.target.id === 'dayModal') closeModal();
    });

    $('#saveEvent').addEventListener('click', async () => {
      const id = $('#dayModal').dataset.eventId || uid();
      const ev = {
        id,
        date: modalDate,
        title: $('#evTitle').value.trim() || 'Marco',
        description: $('#evDesc').value.trim(),
        category: $('#evCat').value
      };
      await upsertEvent(ev);
      closeModal();
      renderCalendar();
      toast('Marco salvo');
    });

    $('#delEvent').addEventListener('click', async () => {
      const id = $('#dayModal').dataset.eventId;
      if (!id) return;
      await removeEvent(id);
      closeModal();
      renderCalendar();
      toast('Marco removido');
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });
  }

  // ====== INIT ======
  async function init(){
    initTheme();
    initBrandAnimation();
    initMenu();
    initReveal();
    initCountdown();
    initSupabase();
    await loadEvents();

    const t = new Date();
    viewMonth = t.getMonth();
    viewYear = t.getFullYear();
    // Se estamos antes de maio 2026, força a visão para maio 2026
    if (t < new Date(2026, 4, 1)){
      viewMonth = 4; viewYear = 2026;
    }
    renderCalendar();
    initControls();
  }

  if (document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
