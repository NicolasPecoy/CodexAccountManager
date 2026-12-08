(() => {
  const thread = 'https://github.com/NicolasPecoy/CodexAccountManager/issues/1';
  const endpoint = 'https://api.github.com/repos/NicolasPecoy/CodexAccountManager/issues/1/comments';
  const section = document.getElementById('comments');
  const list = document.getElementById('comments-list');
  const status = document.getElementById('comments-status');
  const refresh = document.getElementById('comments-refresh');
  const more = document.getElementById('comments-more');
  const copy = {
    en: {loading:'Loading comments…', empty:'No comments yet. Be the first to share your feedback.', ready:'Comments from the public GitHub discussion.', failed:'Comments could not be loaded here. You can still read and post on GitHub.', link:'View comment on GitHub', unknown:'GitHub user'},
    es: {loading:'Cargando comentarios…', empty:'Todavía no hay comentarios. Sé el primero en compartir tu opinión.', ready:'Comentarios de la conversación pública en GitHub.', failed:'No se pudieron cargar los comentarios aquí. Podés leer y publicar en GitHub.', link:'Ver comentario en GitHub', unknown:'Usuario de GitHub'}
  };
  let comments = [], state = 'loading', busy = false, nextPage = null, loadedAt = 0;
  function render() {
    const language = document.documentElement.lang === 'es' ? 'es' : 'en';
    const t = copy[language];
    status.textContent = t[state]; refresh.disabled = busy; more.disabled = busy;
    more.hidden = nextPage === null;
    list.setAttribute('aria-busy', String(busy));
    list.replaceChildren();
    for (const comment of comments) {
      const article = document.createElement('article'); article.className = 'comment';
      const header = document.createElement('div'); header.className = 'comment-header';
      const author = document.createElement('strong'); author.textContent = comment.user?.login ? '@' + comment.user.login : t.unknown;
      const date = new Date(comment.created_at);
      header.append(author);
      if (!Number.isNaN(date.getTime())) {
        const time = document.createElement('time'); time.dateTime = date.toISOString();
        time.textContent = new Intl.DateTimeFormat(language, {dateStyle:'medium', timeStyle:'short'}).format(date);
        header.append(time);
      }
      const body = document.createElement('p'); body.className = 'comment-body';
      // Comments are untrusted public text. Never insert API-provided HTML.
      body.textContent = comment.body_text ?? comment.body ?? '';
      const link = document.createElement('a'); link.className = 'comment-link';
      link.href = thread + '#issuecomment-' + comment.id; link.textContent = t.link;
      link.target = '_blank'; link.rel = 'noopener noreferrer';
      article.append(header, body, link); list.append(article);
    }
  }
  async function load(page = 1) {
    if (busy) return;
    busy = true; state = 'loading'; render();
    try {
      const response = await fetch(`${endpoint}?per_page=20&page=${page}`, {
        headers:{Accept:'application/vnd.github.text+json'}, signal:AbortSignal.timeout(10000), cache:'no-store', credentials:'omit'
      });
      if (!response.ok) throw Error('Comments unavailable');
      const data = await response.json();
      if (!Array.isArray(data)) throw Error('Invalid comments response');
      const valid = data.filter(comment => Number.isSafeInteger(comment.id) && comment.id > 0 && !comment.minimized && (typeof comment.body_text === 'string' || typeof comment.body === 'string'));
      comments = page === 1 ? valid : [...comments, ...valid.filter(comment => !comments.some(existing => existing.id === comment.id))];
      nextPage = /rel="next"/.test(response.headers.get('link') || '') ? page + 1 : null;
      state = comments.length ? 'ready' : 'empty'; loadedAt = Date.now();
    } catch { state = 'failed'; }
    finally { busy = false; render(); }
  }
  refresh.addEventListener('click', () => load(1));
  more.addEventListener('click', () => { if(nextPage !== null) load(nextPage); });
  window.addEventListener('cam-language-changed', render);
  window.addEventListener('focus', () => { if(loadedAt && Date.now() - loadedAt > 30000) load(1); });
  render();
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if(entries.some(entry => entry.isIntersecting)) { observer.disconnect(); load(1); }
    }, {rootMargin:'200px'});
    observer.observe(section);
  } else load(1);
})();
