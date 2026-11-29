/* 匈牙利文化常识考试 · 双语学习平台 */
(function () {
  'use strict';
  const D = window.APP_DATA;
  const KEY = 'magyarvizsga_state_v1';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function attr(s) { return esc(s); }
  function shuffle(a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[b[i], b[j]] = [b[j], b[i]]; } return b; }
  function load() {
    try { return Object.assign({ lang: 'both', theme: 'light', practiced: {}, vocabKnown: {}, mistakes: [], examHistory: [], studyTopic: 'symbols' }, JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (e) { return { lang: 'both', theme: 'light', practiced: {}, vocabKnown: {}, mistakes: [], examHistory: [], studyTopic: 'symbols' }; }
  }

  const App = {
    state: load(),
    page: 'home',
    ps: { topic: 'all', type: 'all', list: D.questions.slice(), idx: 0, show: false },
    vs: { cat: 'all', q: '' },
    es: null,

    save() { try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch (e) { } },
    toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove('show'), 2200); },

    setLang(l) {
      this.state.lang = l; this.save();
      $$('.lang-switch button').forEach(b => b.classList.toggle('active', b.dataset.lang === l));
      this.render();
    },
    toggleTheme() {
      this.state.theme = this.state.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = this.state.theme; this.save();
    },
    go(page) {
      this.page = page;
      $$('#tabbar button').forEach(b => b.classList.toggle('active', b.dataset.page === page));
      if (page === 'exam' && this.es && this.es.phase === 'running') { /* 保留进度 */ }
      this.render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    speak(text) {
      if (!('speechSynthesis' in window)) { this.toast('当前浏览器不支持语音朗读'); return; }
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'hu-HU'; u.rate = 0.85;
        speechSynthesis.speak(u);
      } catch (e) { this.toast('朗读失败，请检查浏览器语音设置'); }
    },
    speakBtn(t, e) { if (e && e.stopPropagation) e.stopPropagation(); this.speak(t); },

    /* ---------- 双语渲染辅助 ---------- */
    pair(hu, zh, clsHu, clsZh) {
      clsHu = clsHu || 'qtext hu'; clsZh = clsZh || 'qsub';
      if (this.state.lang === 'zh') return zh ? `<div class="${clsZh}">${esc(zh)}</div>` : `<div class="${clsZh} muted">${esc(hu)}</div>`;
      if (this.state.lang === 'hu') return hu ? `<div class="${clsHu}" data-lang="hu">${esc(hu)} <button class="speak" data-t="${attr(hu)}" onclick="App.speakBtn(this.dataset.t,event)">🔊</button></div>` : `<div class="${clsHu}" data-lang="hu">${esc(zh)}</div>`;
      let out = '';
      if (hu) out += `<div class="${clsHu}" data-lang="hu">${esc(hu)} <button class="speak" data-t="${attr(hu)}" onclick="App.speakBtn(this.dataset.t,event)">🔊</button></div>`;
      if (zh) out += `<div class="${clsZh}">${esc(zh)}</div>`;
      return out || '<div class="muted">—</div>';
    },

    /* ---------- 渲染入口 ---------- */
    render() {
      const r = $('#app');
      const map = { home: () => this.home(), practice: () => this.practice(), exam: () => this.exam(), vocab: () => this.vocab(), study: () => this.study(), dict: () => this.dict(), guide: () => this.guide(), mistakes: () => this.mistakes() };
      r.innerHTML = (map[this.page] || map.home)();
      if (this.page === 'dict') this.bindDict();
      if (this.page === 'exam' && this.es && this.es.phase === 'running') this.startTimer();
    },

    /* ---------- 首页 ---------- */
    home() {
      const s = this.state;
      const vals = Object.values(s.practiced);
      const known = vals.filter(v => v === 'known').length;
      const again = vals.filter(v => v === 'again').length;
      const acc = known + again ? Math.round(known / (known + again) * 100) : 0;
      const vknown = Object.keys(s.vocabKnown).length;
      const e = D.exam;
      const topicCards = D.topics.map(t => {
        const total = D.questions.filter(q => q.topic === t.id).length;
        const mastered = D.questions.filter(q => q.topic === t.id && s.practiced[q.id] === 'known').length;
        return `<div class="topic-card" onclick="App.practiceStart('${t.id}')">
          <div class="ic">${t.icon}</div><div style="flex:1"><b>${esc(t.zh)}</b>
          <small>${esc(t.hu)} · ${total} 题</small>
          <div class="bar"><i style="width:${total ? mastered / total * 100 : 0}%;background:${t.color}"></i></div></div></div>`;
      }).join('');
      const last = s.examHistory.length ? s.examHistory[s.examHistory.length - 1] : null;

      return `<section class="hero">
          <h1>匈牙利文化常识考试 · 双语学习平台</h1>
          <p>Magyar kulturális ismereti vizsga — 覆盖官方 6 大主题、${D.questions.length} 道题库、${D.vocab.length} 张词汇卡与 ${Object.keys(D.dictionary).length} 条匈中词典。中匈双语对照、点词即译、语音朗读、模拟考试与错题本，助你高效备考。</p>
          <div class="hero-actions">
            <button class="btn light" onclick="App.examStart()">📝 开始模拟考试</button>
            <button class="btn light" onclick="App.practiceStart('all',true)">🎲 随机练习</button>
            <button class="btn light" onclick="App.go('vocab')">🃏 背词汇卡</button>
          </div>
        </section>
        <div class="grid grid-4" style="margin-top:16px">
          <div class="card stat"><div class="num">${known}</div><div class="lbl">已掌握题目</div></div>
          <div class="card stat"><div class="num">${acc}%</div><div class="lbl">练习正确率</div></div>
          <div class="card stat"><div class="num">${vknown}</div><div class="lbl">认识词汇</div></div>
          <div class="card stat"><div class="num">${s.mistakes.length}</div><div class="lbl">错题待复习</div></div>
        </div>
        <div class="grid grid-2" style="margin-top:16px">
          <div class="card">
            <h2>考试速览</h2>
            <div class="exam-facts">
              <div class="fact"><b>${e.questions}</b><small>道题</small></div>
              <div class="fact"><b>${e.minutes}</b><small>分钟</small></div>
              <div class="fact"><b>${e.totalPoints}</b><small>总分</small></div>
              <div class="fact"><b>${e.passPoints}</b><small>及格线</small></div>
            </div>
            <p class="small muted">6 大主题各出 2 题；书面考试，语言为匈牙利语。达到 16 分（50%+1）即为通过。</p>
            ${last ? `<div class="tag green">最近一次模拟：${last.score}/${e.totalPoints} 分 · ${last.passed ? '通过' : '未通过'} · ${esc(last.date)}</div>` : ''}
            <div style="margin-top:14px"><button class="btn sm" onclick="App.go('guide')">查看完整考试指南 →</button></div>
          </div>
          <div class="card">
            <h2>今日学习建议</h2>
            <p class="small">① 先背 <b>50 张核心词汇卡</b>，熟悉匈语关键词；</p>
            <p class="small">② 按 6 大主题做题，先中文理解、再匈语记忆；</p>
            <p class="small">③ 重点攻克国歌默写、国家节日、历史年份与宪法机构；</p>
            <p class="small">④ 用「模拟考试」计时训练，目标稳定 16 分以上。</p>
            <div class="row" style="margin-top:10px"><button class="btn sm green" onclick="App.go('study')">打开学习资料</button><button class="btn sm" onclick="App.go('dict')">查词翻译</button></div>
          </div>
        </div>
        <h2 style="margin:24px 0 12px">按主题练习</h2>
        <div class="grid grid-3">${topicCards}</div>`;
    },

    /* ---------- 分类练习 ---------- */
    practiceStart(topic, random) {
      const types = [...new Set(D.questions.map(q => q.type))];
      this.ps.topic = topic || 'all';
      this.ps.type = 'all';
      this.ps.idx = 0; this.ps.show = false;
      let list = D.questions.filter(q => topic === 'all' || q.topic === topic);
      this.ps.list = random ? shuffle(list) : list;
      this.go('practice');
    },
    practiceFilter(kind, val) {
      this.ps[kind] = val; this.ps.idx = 0; this.ps.show = false;
      let list = D.questions.filter(q => (this.ps.topic === 'all' || q.topic === this.ps.topic) && (this.ps.type === 'all' || q.type === this.ps.type));
      this.ps.list = list; this.render();
    },
    practice() {
      const p = this.ps, list = p.list;
      const types = [...new Set(D.questions.map(q => q.type))];
      const chips = ['all', ...types].map(t => `<button class="chip ${p.type === t ? 'active' : ''}" onclick="App.practiceFilter('type','${attr(t)}')">${t === 'all' ? '全部题型' : esc(t)}</button>`).join('');
      const topics = [{ id: 'all', zh: '全部主题' }, ...D.topics].map(t => `<button class="chip ${p.topic === t.id ? 'active' : ''}" onclick="App.practiceFilter('topic','${t.id}')">${esc(t.zh)}</button>`).join('');
      if (!list.length) return `<h2>分类练习</h2><div class="filters">${topics}</div><div class="empty">该分类下暂无题目</div>`;
      const q = list[Math.min(p.idx, list.length - 1)];
      const status = this.state.practiced[q.id];
      const pct = Math.round((p.idx + 1) / list.length * 100);
      return `<div class="row between"><h2 style="margin:0">✏️ 分类练习</h2><span class="muted small">${p.idx + 1} / ${list.length}</span></div>
        <div class="filters" style="margin-top:14px">${topics}</div>
        <div class="filters">${chips}</div>
        <div class="progress"><i style="width:${pct}%"></i></div>
        <div class="qcard">
          <div class="qmeta"><span class="tag red">${esc(q.category)}</span><span class="tag">${esc(q.type)}</span><span class="tag blue">${esc(q.source)}</span>${status ? `<span class="tag ${status === 'known' ? 'green' : 'red'}">${status === 'known' ? '已掌握' : '待复习'}</span>` : ''}</div>
          ${this.pair(q.q_hu, q.q_zh)}
          ${p.show ? `<div class="answer"><div class="tiny muted" style="margin-bottom:5px">参考答案 / Válasz</div>${this.pair(q.a_hu, q.a_zh, 'hu', 'small muted')}${q.note ? `<div class="note">💡 ${esc(q.note)}</div>` : ''}</div>` : '<div class="row" style="margin-top:18px"><button class="btn primary" onclick="App.ps.show=true;App.render()">显示答案 👁</button></div>'}
          ${p.show ? `<div class="row" style="margin-top:14px">
              <button class="btn ${status === 'known' ? 'green' : ''}" onclick="App.mark(${q.id},'known')">✓ 已掌握</button>
              <button class="btn ${status === 'again' ? 'primary' : ''}" onclick="App.mark(${q.id},'again')">↻ 再练一次</button>
              <button class="btn ghost" onclick="App.ps.show=false;App.render()">隐藏答案</button>
            </div>` : ''}
          <div class="qnav">
            <button class="btn sm" onclick="App.ps.idx=Math.max(0,App.ps.idx-1);App.ps.show=false;App.render()" ${p.idx === 0 ? 'disabled' : ''}>← 上一题</button>
            <button class="btn sm primary" onclick="App.ps.idx=Math.min(App.ps.list.length-1,App.ps.idx+1);App.ps.show=false;App.render()" ${p.idx >= list.length - 1 ? 'disabled' : ''}>下一题 →</button>
          </div>
        </div>`;
    },
    mark(id, val) {
      this.state.practiced[id] = val;
      if (val === 'known') this.state.mistakes = this.state.mistakes.filter(x => x !== id);
      else if (!this.state.mistakes.includes(id)) this.state.mistakes.push(id);
      this.save(); this.toast(val === 'known' ? '已标记为掌握 ✓' : '已加入错题本 ↻');
      if (this.ps.idx < this.ps.list.length - 1) { this.ps.idx++; this.ps.show = false; }
      this.render();
    },

    /* ---------- 模拟考试 ---------- */
    examStart() {
      const by = {};
      D.topics.forEach(t => by[t.id] = shuffle(D.questions.filter(q => q.topic === t.id)));
      const items = [];
      D.topics.forEach(t => by[t.id].slice(0, 2).forEach(q => items.push(q)));
      this.es = { phase: 'intro', items: shuffle(items), idx: 0, answers: [], grades: [], seconds: D.exam.minutes * 60, timer: null, date: '' };
      this.es.answers = this.es.items.map(() => '');
      this.es.grades = this.es.items.map(() => null);
      this.go('exam');
    },
    examBegin() { this.es.phase = 'running'; this.es.seconds = D.exam.minutes * 60; this.render(); },
    examSubmit(auto) {
      if (!this.es || this.es.phase !== 'running') return;
      if (!auto && !confirm('确定交卷？未作答的题目将按 0 分计算。')) return;
      clearInterval(this.es.timer); this.es.timer = null;
      this.es.phase = 'result';
      this.es.date = new Date().toLocaleString('zh-CN', { hour12: false });
      const passed = this.score() >= D.exam.passPoints;
      this.state.examHistory.push({ date: this.es.date, score: this.score(), passed });
      this.save();
      this.render(); window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    score() { return (this.es ? this.es.grades : []).reduce((a, g) => a + (g == null ? 0 : g * D.exam.totalPoints / D.exam.questions), 0); },
    grade(i, v) { this.es.grades[i] = v; this.render(); },
    startTimer() {
      if (this.es.timer) return;
      this.es.timer = setInterval(() => {
        if (!this.es || this.es.phase !== 'running') { clearInterval(this.es.timer); this.es.timer = null; return; }
        this.es.seconds--;
        const el = $('#timer'); if (el) el.textContent = this.fmt(this.es.seconds);
        if (this.es.seconds <= 0) this.examSubmit(true);
      }, 1000);
    },
    fmt(s) { const m = Math.floor(s / 60), ss = s % 60; return String(m).padStart(2, '0') + ':' + String(ss).padStart(2, '0'); },
    exam() {
      const es = this.es, e = D.exam;
      if (!es) {
        return `<h2>📝 模拟考试</h2><div class="exam-hero"><p>完全模拟真实考试：系统从 6 大主题中各抽取 2 题，共 ${e.questions} 题，计时 ${e.minutes} 分钟。作答后对照双语参考答案自评，总分 ${e.totalPoints}，达到 ${e.passPoints} 分即通过。</p>
          <div class="exam-facts"><div class="fact"><b>${e.questions}</b><small>道题</small></div><div class="fact"><b>${e.minutes}</b><small>分钟</small></div><div class="fact"><b>${e.passPoints}</b><small>及格分</small></div><div class="fact"><b>6×2</b><small>主题分布</small></div></div>
          <p class="small muted">提示：本平台为学习工具，正式考试请按「考试指南」中的官方渠道报名。</p>
          <button class="btn primary" onclick="App.examStart();App.examBegin()">开始模拟考试 →</button></div>`;
      }
      if (es.phase === 'intro') return `<div class="exam-hero"><h2>准备开始</h2><p>点击开始后计时器启动，共 ${e.questions} 题 / ${e.minutes} 分钟。</p><button class="btn primary" onclick="App.examBegin()">开始答题 →</button><button class="btn" onclick="App.examStart()">重新组卷</button></div>`;
      if (es.phase === 'running') {
        const q = es.items[es.idx];
        const grid = es.items.map((_, i) => `<button class="${i === es.idx ? 'cur' : ''} ${es.answers[i].trim() ? 'done' : ''}" onclick="App.es.idx=${i};App.render()">${i + 1}</button>`).join('');
        return `<div class="row between"><h2 style="margin:0">📝 模拟考试</h2><div class="row"><span class="small muted">剩餘时间</span><span class="timer" id="timer">${this.fmt(es.seconds)}</span></div></div>
          <div class="grid" style="grid-template-columns:1fr 240px;margin-top:16px;align-items:start">
            <div class="qcard">
              <div class="qmeta"><span class="tag red">第 ${es.idx + 1} / ${es.items.length} 题</span><span class="tag">${esc(q.category)}</span><span class="tag">${esc(q.type)}</span></div>
              ${this.pair(q.q_hu, q.q_zh)}
              <textarea placeholder="在此作答（可用中文或匈牙利语）…" oninput="App.es.answers[${es.idx}]=this.value">${esc(es.answers[es.idx])}</textarea>
              <div class="qnav">
                <button class="btn sm" onclick="App.es.idx=Math.max(0,App.es.idx-1);App.render()" ${es.idx === 0 ? 'disabled' : ''}>← 上一题</button>
                <div class="row"><button class="btn sm" onclick="App.es.idx=Math.min(App.es.items.length-1,App.es.idx+1);App.render()" ${es.idx === es.items.length - 1 ? 'disabled' : ''}>下一题 →</button>
                <button class="btn sm primary" onclick="App.examSubmit()">交卷并评分</button></div>
              </div>
            </div>
            <div class="card"><h3>答题卡</h3><div class="exam-grid">${grid}</div><p class="tiny muted" style="margin-top:12px">绿色 = 已作答。交卷后逐题对照答案自评。</p></div>
          </div>`;
      }
      // result
      const score = this.score(), passed = score >= e.passPoints;
      const items = es.items.map((q, i) => `<div class="card" style="margin-top:12px">
          <div class="row between"><div class="row"><span class="tag red">第 ${i + 1} 题</span><span class="tag">${esc(q.category)}</span></div><b>${es.grades[i] == null ? '未评分' : es.grades[i] + ' 分'}</b></div>
          ${this.pair(q.q_hu, q.q_zh, 'qtext hu', 'small muted')}
          <div class="answer"><div class="tiny muted">参考答案</div>${this.pair(q.a_hu, q.a_zh, 'hu', 'small muted')}</div>
          <div class="small muted">你的作答：${esc(es.answers[i] || '（未作答）')}</div>
          <div class="row" style="margin-top:10px">
            <button class="btn sm ${es.grades[i] === 1 ? 'green' : ''}" onclick="App.grade(${i},1)">完全正确 · 2.5</button>
            <button class="btn sm ${es.grades[i] === 0.5 ? 'primary' : ''}" onclick="App.grade(${i},0.5)">部分正确 · 1.25</button>
            <button class="btn sm ${es.grades[i] === 0 ? 'primary' : ''}" onclick="App.grade(${i},0)">错误 · 0</button>
          </div></div>`).join('');
      return `<div class="card" style="text-align:center">
          <div class="score-ring" style="background:conic-gradient(${passed ? 'var(--green)' : 'var(--red)'} ${score / e.totalPoints * 360}deg,var(--surface2) 0);color:${passed ? 'var(--green)' : 'var(--red)'}">
            <div style="width:108px;height:108px;border-radius:50%;background:var(--surface);display:grid;place-items:center">${score}</div></div>
          <h2>${passed ? '🎉 恭喜通过！' : '💪 继续加油！'}</h2>
          <p class="muted">得分 ${score} / ${e.totalPoints} · 及格线 ${e.passPoints} 分 · ${esc(es.date)}</p>
          <div class="row" style="justify-content:center"><button class="btn primary" onclick="App.examStart();App.examBegin()">再考一次</button><button class="btn" onclick="App.go('home')">返回首页</button></div>
        </div>
        <h2 style="margin:24px 0 6px">逐题对照与自评</h2><p class="small muted">请对照参考答案如实评分，总分会实时更新。</p>${items}`;
    },

    /* ---------- 词汇卡 ---------- */
    vocabFilter(cat) { this.vs.cat = cat; this.render(); },
    vocabSearch(q) { this.vs.q = q; this.render(); },
    vocabFlip(i) { const el = $(`[data-vcard="${i}"]`); if (el) el.classList.toggle('flipped'); },
    vocabKnown(i, v) {
      if (v) this.state.vocabKnown[i] = true; else delete this.state.vocabKnown[i];
      this.save(); this.toast(v ? '已加入认识清单 ✓' : '已取消标记'); this.render();
    },
    vocab() {
      const cats = ['all', ...new Set(D.vocab.map(v => v.cat || v.category))];
      let list = D.vocab.filter(v => this.vs.cat === 'all' || (v.cat || v.category) === this.vs.cat);
      const q = this.vs.q.trim().toLowerCase();
      if (q) list = list.filter(v => (v.hu + ' ' + v.zh).toLowerCase().includes(q));
      const chips = cats.map(c => `<button class="chip ${this.vs.cat === c ? 'active' : ''}" onclick="App.vocabFilter('${attr(c)}')">${c === 'all' ? '全部' : esc(c)}</button>`).join('');
      const cards = list.map(v => {
        const i = v.no;
        return `<div><div class="vocab-card" data-vcard="${i}" onclick="App.vocabFlip(${i})">
            <div class="vocab-inner">
              <div class="vocab-face"><div class="big hu" data-lang="hu">${esc(v.hu)}</div><div class="cat">点击翻面 · ${esc(v.cat || v.category)}</div></div>
              <div class="vocab-face back"><div class="big">${esc(v.zh)}</div><div class="cat">${esc(v.cat || v.category)}</div></div>
            </div></div>
            <div class="vocab-foot"><button class="btn sm" onclick="App.speak('${attr(v.hu)}')">🔊 朗读</button>
            <button class="btn sm ${this.state.vocabKnown[i] ? 'green' : ''}" onclick="App.vocabKnown(${i},${!this.state.vocabKnown[i]})">${this.state.vocabKnown[i] ? '✓ 认识' : '标记认识'}</button></div></div>`;
      }).join('');
      return `<div class="row between"><h2 style="margin:0">🃏 中匈词汇卡</h2><span class="muted small">已认识 ${Object.keys(this.state.vocabKnown).length} / ${D.vocab.length}</span></div>
        <p class="small muted" style="margin-top:8px">点击卡片翻面查看中文释义；点击「朗读」听匈语发音（需浏览器支持）。</p>
        <input class="search" style="margin:14px 0" placeholder="搜索匈牙利语或中文…" value="${attr(this.vs.q)}" oninput="App.vocabSearch(this.value)">
        <div class="filters">${chips}</div>
        ${list.length ? `<div class="grid grid-3">${cards}</div>` : '<div class="empty">没有匹配的词汇</div>'}`;
    },

    /* ---------- 学习资料 ---------- */
    study() {
      const t = this.state.studyTopic;
      const tabs = D.topics.map(x => `<button class="chip ${t === x.id ? 'active' : ''}" onclick="App.state.studyTopic='${x.id}';App.save();App.render()">${x.icon} ${esc(x.zh)}</button>`).join('');
      const sec = D.study.find(s => s.topic === t) || D.study[0];
      const items = sec.items.map((it, i) => `<div class="study-item"><div class="zh">${i + 1}. ${esc(it.zh)}</div><div class="hu" data-lang="hu">${esc(it.hu)} <button class="speak" data-t="${attr(it.hu)}" onclick="App.speakBtn(this.dataset.t,event)">🔊</button></div></div>`).join('');
      return `<h2>📚 官方主题学习资料</h2><p class="small muted">依据官方 2026 年学习资料（中/匈/英版）整理，六大主题与正式考试一致。</p>
        <div class="filters" style="margin-top:14px">${tabs}</div>
        <div class="card"><h2>${esc(sec.title_zh)}</h2><p class="muted hu">${esc(sec.title_hu)}</p>${items}</div>
        <div class="card"><h3>配套练习</h3><p class="small">学完本主题后，立即做题巩固。</p><button class="btn primary sm" onclick="App.practiceStart('${t}')">练习「${esc(sec.title_zh)}」→</button></div>`;
    },

    /* ---------- 词典翻译 ---------- */
    dict() {
      return `<h2>🔤 匈中词典 / 翻译</h2>
        <p class="small muted">内置 ${Object.keys(D.dictionary).length} 条考试高频匈中词条。输入单词或句子查询；也可在任意页面上<b>点选匈牙利语文字</b>，即时查看中文释义。</p>
        <input class="search" id="dictInput" style="margin:14px 0" placeholder="例如：Alaptörvény / nemzeti ünnep / 输入整句…" autocomplete="off">
        <div id="dictResult" class="dict-out"></div>
        <div class="card" style="margin-top:16px"><h3>使用提示</h3>
          <p class="small">· 支持整句逐词翻译：未知词会以灰色标出；</p>
          <p class="small">· 朗读使用浏览器匈牙利语语音（hu-HU）；</p>
          <p class="small">· 未收录的内容可借助在线翻译：<a id="extLink" href="https://translate.google.com/?sl=hu&tl=zh-CN" target="_blank" rel="noopener">Google 翻译 ↗</a></p>
        </div>`;
    },
    bindDict() {
      const input = $('#dictInput'); if (!input) return;
      const out = $('#dictResult');
      const run = () => {
        const q = input.value.trim();
        $('#extLink').href = 'https://translate.google.com/?sl=hu&tl=zh-CN&text=' + encodeURIComponent(q);
        if (!q) { out.innerHTML = '<div class="empty"><div class="em">🔍</div>输入匈牙利语单词或句子开始查询</div>'; return; }
        const lower = q.toLowerCase();
        const exact = D.dictionary[q] || D.dictionary[lower];
        const partial = Object.keys(D.dictionary).filter(k => k.toLowerCase().includes(lower) && k.toLowerCase() !== lower).slice(0, 12);
        const tokens = q.split(/[\s,.;:!?()\[\]"”„]+/).filter(Boolean);
        const words = tokens.map(t => {
          const clean = t.replace(/[^\p{L}ÍéáőóúüöŐÓÚÜÖ ÉÁ]/gu, '');
          const key = clean.toLowerCase();
          const hit = D.dictionary[clean] || D.dictionary[key] || D.dictionary[t] || D.dictionary[t.toLowerCase()];
          return hit ? `<span class="dict-entry"><b>${esc(t)}</b><span>${esc(hit)}</span></span>` : `<span class="dict-entry unknown"><b>${esc(t)}</b><span>未收录</span></span>`;
        }).join('');
        out.innerHTML = `${exact ? `<div class="dict-entry" style="background:var(--green-soft)"><b>${esc(q)}</b><span>${esc(exact)}</span></div>` : ''}
          ${partial.length ? `<div class="card"><h3>相关词条</h3>${partial.map(k => `<div class="dict-entry"><b>${esc(k)}</b><span>${esc(D.dictionary[k])}</span></div>`).join('')}</div>` : ''}
          ${tokens.length > 1 || !exact ? `<div class="card"><div class="row between"><h3>逐词对照</h3><button class="btn sm" onclick="App.speak('${attr(q)}')">🔊 朗读整句</button></div><div class="dict-out">${words}</div></div>` : ''}
          ${!exact && !partial.length && tokens.length === 1 ? `<div class="empty">未收录该词，可点击上方在线翻译链接查询。</div>` : ''}`;
      };
      input.addEventListener('input', run);
      input.addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
      run();
    },

    /* ---------- 考试指南 ---------- */
    guide() {
      const e = D.exam;
      const rows = D.examGuide.map((g, i) => `<div class="study-item"><div class="zh">${i + 1}. ${esc(g.zh)}</div><div class="hu" data-lang="hu">${esc(g.hu)}</div></div>`).join('');
      return `<h2>ℹ️ 考试指南</h2><div class="grid grid-2">
        <div class="card"><h3>基本信息 / Alapadatok</h3>
          <p class="small"><b>考试名称：</b>${esc(e.title_zh)} / <span class="hu">${esc(e.title_hu)}</span></p>
          <p class="small"><b>题量时长：</b>${e.questions} 题 · ${e.minutes} 分钟 · 总分 ${e.totalPoints} · 及格 ${e.passPoints}</p>
          <p class="small"><b>考试语言：</b>匈牙利语（书面）</p>
          <p class="small"><b>考试费：</b>${esc(e.fee)} / ${esc(e.feeHu)}</p>
          <p class="small"><b>地点：</b>${esc(e.location)}</p>
          <p class="small"><b>邮箱：</b>${esc(e.email)}</p>
          <p class="small"><b>当天流程：</b>${esc(e.schedule)}</p>
          <p class="small"><b>法律依据：</b>${esc(e.law)}</p></div>
        <div class="card"><h3>六大主题 / Témakörök</h3>${D.topics.map((t, i) => `<p class="small">${i + 1}. <b>${esc(t.zh)}</b><br><span class="muted hu">${esc(t.hu)}</span></p>`).join('')}</div>
        </div>
        <div class="card" style="margin-top:16px"><h3>报名、流程与规则</h3>${rows}</div>
        <div class="card" style="margin-top:16px"><h3>学习建议</h3><p class="small">本平台题目与资料仅供学习练习。正式报名、考试时间和费用以布达佩斯首都政府办公室官方通知为准。</p>
        <button class="btn primary sm" onclick="App.examStart()">立即模拟考试 →</button></div>`;
    },

    /* ---------- 错题本 ---------- */
    mistakes() {
      const ids = this.state.mistakes;
      const list = ids.map(id => D.questions.find(q => q.id === id)).filter(Boolean);
      const cards = list.map(q => `<div class="card"><div class="qmeta"><span class="tag red">${esc(q.category)}</span><span class="tag">${esc(q.type)}</span></div>
          ${this.pair(q.q_hu, q.q_zh, 'qtext hu', 'small muted')}
          <div class="answer"><div class="tiny muted">参考答案</div>${this.pair(q.a_hu, q.a_zh, 'hu', 'small muted')}</div>
          <div class="row"><button class="btn sm green" onclick="App.mark(${q.id},'known')">✓ 已掌握，移出错题本</button><button class="btn sm" onclick="App.speak('${attr(q.q_hu || q.q_zh)}')">🔊 朗读</button></div></div>`).join('');
      return `<div class="row between"><h2 style="margin:0">⭐ 错题本</h2><span class="muted small">${list.length} 题</span></div>
        ${list.length ? cards : '<div class="empty"><div class="em">🎉</div>错题本是空的。去练习一些题目吧！<br><br><button class="btn primary sm" onclick="App.go(\'practice\')">开始练习</button></div>'}`;
    }
  };

  /* ---------- 点词翻译 ---------- */
  function lookup(word) {
    const clean = word.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
    if (!clean) return null;
    return D.dictionary[clean] || D.dictionary[clean.toLowerCase()] || D.dictionary[clean[0].toUpperCase() + clean.slice(1).toLowerCase()] || null;
  }
  function caretWord(ev) {
    const sel = window.getSelection();
    if (sel && sel.toString().trim() && sel.toString().trim().length < 60) return sel.toString().trim();
    let range = null;
    if (document.caretRangeFromPoint) range = document.caretRangeFromPoint(ev.clientX, ev.clientY);
    else if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(ev.clientX, ev.clientY); if (p) { range = document.createRange(); range.setStart(p.offsetNode, p.offset); } }
    if (!range || range.startContainer.nodeType !== 3) return '';
    const text = range.startContainer.textContent, pos = range.startOffset;
    let s = pos, e = pos;
    const isLetter = c => /[\p{L}ÁÉÍÓÖŐÚÜŰáéíóöőúüű]/u.test(c || '');
    while (s > 0 && isLetter(text[s - 1])) s--;
    while (e < text.length && isLetter(text[e])) e++;
    return s < e ? text.slice(s, e) : '';
  }
  document.addEventListener('click', ev => {
    const host = ev.target.closest && ev.target.closest('[data-lang="hu"]');
    const popup = $('#wordpopup');
    if (!host || ev.target.closest('button,a,.vocab-card')) { popup.hidden = true; return; }
    const w = caretWord(ev);
    if (!w) { popup.hidden = true; return; }
    const hit = lookup(w);
    popup.innerHTML = `<b>${esc(w)}</b>${hit ? esc(hit) : '<span class="unknown">词典未收录该词</span>'}<br><a href="https://translate.google.com/?sl=hu&tl=zh-CN&text=${encodeURIComponent(w)}" target="_blank" rel="noopener">在线翻译 ↗</a>`;
    popup.hidden = false;
    const x = Math.min(ev.clientX + 12, window.innerWidth - 290), y = Math.min(ev.clientY + 14, window.innerHeight - 110);
    popup.style.left = Math.max(8, x) + 'px'; popup.style.top = Math.max(8, y) + 'px';
    clearTimeout(App._pt); App._pt = setTimeout(() => { popup.hidden = true; }, 5000);
  });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape') $('#wordpopup').hidden = true; });

  document.addEventListener('DOMContentLoaded', () => {
    document.documentElement.dataset.theme = App.state.theme;
    $$('.lang-switch button').forEach(b => b.classList.toggle('active', b.dataset.lang === App.state.lang));
    $$('#tabbar button').forEach(b => b.addEventListener('click', () => App.go(b.dataset.page)));
    App.render();
  });
  window.App = App;
})();
