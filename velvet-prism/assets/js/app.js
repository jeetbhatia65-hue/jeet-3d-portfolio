/* Velvet Prism member area: confirmations, photo preview, character count, live chat. */
(() => {
  'use strict';

  // ask before destructive actions
  document.querySelectorAll('form[data-confirm]').forEach((f) => {
    f.addEventListener('submit', (e) => {
      if (!window.confirm(f.dataset.confirm)) e.preventDefault();
    });
  });

  // preview a chosen photo before upload
  document.querySelectorAll('input[type="file"][data-preview]').forEach((input) => {
    const img = document.querySelector(input.dataset.preview);
    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      if (!img) return;
      if (!file || !/^image\//.test(file.type)) { img.hidden = true; return; }
      if (img.dataset.url) URL.revokeObjectURL(img.dataset.url);
      img.dataset.url = URL.createObjectURL(file);
      img.src = img.dataset.url;
      img.hidden = false;
    });
  });

  // characters left
  document.querySelectorAll('textarea[data-count]').forEach((ta) => {
    const out = document.querySelector(ta.dataset.count);
    const max = Number(ta.getAttribute('maxlength')) || 0;
    const show = () => { if (out && max) out.textContent = `${ta.value.length} / ${max}`; };
    ta.addEventListener('input', show);
    show();
  });

  // chat: keep the newest message in view and fetch new ones every few seconds
  const log = document.getElementById('chat-log');
  if (log && log.dataset.poll) {
    const toEnd = () => { log.scrollTop = log.scrollHeight; };
    toEnd();
    let last = Number(log.dataset.last) || 0;
    let busy = false;
    const add = (m) => {
      if (log.querySelector(`[data-id="${m.id}"]`)) return;
      const empty = log.querySelector('.chat-empty');
      if (empty) empty.remove();
      const li = document.createElement('li');
      li.className = `msg ${m.mine ? 'msg-mine' : 'msg-theirs'}`;
      li.dataset.id = m.id;
      const p = document.createElement('p');
      m.body.split('\n').forEach((line, i) => { if (i) p.appendChild(document.createElement('br')); p.appendChild(document.createTextNode(line)); });
      const t = document.createElement('time');
      t.textContent = m.time;
      li.append(p, t);
      log.appendChild(li);
    };
    const poll = async () => {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const r = await fetch(`${log.dataset.poll}&after=${last}`, { credentials: 'same-origin', headers: { Accept: 'application/json' } });
        if (r.ok) {
          const data = await r.json();
          const near = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
          (data.messages || []).forEach((m) => { add(m); last = Math.max(last, m.id); });
          if (near) toEnd();
        }
      } catch (e) { /* offline: try again on the next tick */ }
      busy = false;
    };
    setInterval(poll, 6000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });

    const ta = document.getElementById('msg-body');
    if (ta) {
      ta.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); ta.form.requestSubmit(); }
      });
      if (location.hash === '#composer') ta.focus();
    }
  }
})();
