(()=>{
'use strict';
const $ = s=>document.querySelector(s);
const each = (s,fn)=>document.querySelectorAll(s).forEach(fn);
const icons={
  menu:'<path d="M2 5.5h20M2 12h20M2 18.5h20"/>',
  search:'<circle cx="10.4" cy="10.4" r="7.5"/><path d="m16 16 5.5 5.5"/>',
  save:'<path d="M5 4a1.5 1.5 0 0 1 1.5-1.5h11A1.5 1.5 0 0 1 19 4v17.5l-7-4.8-7 4.8Z"/>',
  book:'<path d="M2 4.3Q7 3 12 6q5-3 10-1.7v15Q17 18 12 21 7 18 2 19.3ZM12 6v15"/>',
  clock:'<circle cx="12" cy="12" r="9.3"/><path d="M12 6.4V12l4 2"/>',
  headphones:'<path d="M2.5 14v-2a9.5 9.5 0 1 1 19 0v2M6 13H4a1.5 1.5 0 0 0-1.5 1.5v4A2.5 2.5 0 0 0 5 21h1q1.5 0 1.5-1.5v-5Q7.5 13 6 13Zm12 0h2a1.5 1.5 0 0 1 1.5 1.5v4A2.5 2.5 0 0 1 19 21h-1q-1.5 0-1.5-1.5v-5q0-1.5 1.5-1.5Z"/>',
  contents:'<path d="M8.5 5.5H22M8.5 12H22M8.5 18.5H22M2 5.5h1.5M2 12h1.5M2 18.5h1.5"/>',
  mail:'<rect x="2" y="4.5" width="20" height="15" rx="1.5"/><path d="m3 6 9 7 9-7"/>',
  close:'<path d="m5 5 14 14M19 5 5 19"/>',
  download:'<path d="M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  play:'<path fill="currentColor" d="M7 4v16l13-8Z"/>',
  pause:'<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  rewind:'<path d="M3 6v5h5M3 11a9 9 0 1 1 2 7"/><text x="12.6" y="16.1" text-anchor="middle" font-family="Arial" font-weight="700" font-size="9.5" stroke="none" fill="currentColor">15</text>'
};
const icon=n=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.7">'+icons[n]+'</svg>';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const get=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('noire-'+key))??fallback}catch{return fallback}};
const set=(key,value)=>{try{localStorage.setItem('noire-'+key,JSON.stringify(value))}catch{}};
// The home page links directly to the full reader until the inline reader is ready.
const features = [
  {
    key: 'how-black-people-should-address-racism', slug: 'how-black-people-should-address-racism',
    title: 'How Black People Should Address Racism', subtitle: 'How can Black communities build power without waiting for racism to end?',
    author: 'Bantu', category: 'Politics', minutes: 8, pages: 7
  },
  {
    key: 'rell', slug: 'against-the-virtue-of-weakness',
    title: 'Against the Virtue of Weakness', subtitle: 'Justine, Power, and the Failure of Moral Idealism',
    author: 'Rell', category: 'Literature', minutes: 17, pages: 16
  }
];
const featureById = id => features.find(f => f.key === id);
const readingURL = 'closed-exit.html';
const chapters = [];
const validKeys = ['book','intro','ch-1','ch-2','ch-3','ch-4','conclusion',...features.map(f => f.key)];
let deskEssays = [];
let narration = 'assets/closed-exit.mp3.mp3';
const requestJSON = url => fetch(url).then(response => {
  if (!response.ok) throw new Error('Could not load ' + url);
  return response.json();
});
function refreshSearch() {
  if (dialog.open && panelName === 'search') results($('#query').value);
}
function indexEssays() {
  for (const f of features) {
    if (f.loading || f.sections) continue;
    f.loading = true;
    fetch(f.slug + '.html').then(response => {
      if (!response.ok) throw new Error('Could not load essay');
      return response.text();
    }).then(text => {
      const doc = new DOMParser().parseFromString(text, 'text/html');
      const entries = doc.querySelectorAll('.copy p[id]');
      f.sections = Array.from(entries.length ? entries : doc.querySelectorAll('.copy section'), section => ({
        id: section.id, text: section.textContent.trim()
      }));
      refreshSearch();
    }).catch(() => { f.loading = false; });
  }
}
function essayRow(f, heading = '', excerpt = '') {
  return '<div class="row"><a href="' + f.slug + '.html' + (heading ? '#' + encodeURIComponent(heading) : '') +
    '"><span class="mini">' + esc(f.category) + ' · ' + esc(f.author) + '</span><span class="title">' + esc(f.title) +
    '</span><small>' + esc(excerpt || f.subtitle) + '</small></a>' +
    (panelName === 'saved' ? saveButton(f.key) : '<time>' + f.minutes + ' min</time>') + '</div>';
}
function findEssays(term) {
  let html = '';
  for (const f of features) {
    const metadata = [f.title, f.subtitle, f.author, f.category, '2026'].join(' ');
    if (searchText(metadata).includes(term)) {
      html += essayRow(f);
      continue;
    }
    const result = f.sections?.find(section => searchText(section.text).includes(term));
    if (result) {
      const start = Math.max(0, searchText(result.text).indexOf(term) - 48);
      html += essayRow(f, result.id, (start ? '…' : '') + result.text.slice(start, start + 130).trim() +
        (start + 130 < result.text.length ? '…' : ''));
    }
  }
  for (const e of deskEssays) {
    if (!searchText([e.title,e.summary,e.category,e.author].join(' ')).includes(term)) continue;
    html += '<div class="row"><a href="essay.html?e=' + encodeURIComponent(e.slug) + '"><span class="mini">' +
      esc(e.category || 'Essay') + ' · ' + esc(e.author || 'The Editors') + '</span><span class="title">' + esc(e.title) + '</span></a></div>';
  }
  return html;
}
function loadJournal() {
  requestJSON('content/closed-exit-audio.json').then(cfg => {
    if (cfg.audio) narration = cfg.audio;
  }).catch(() => {});
  requestJSON('content/closed-exit.json').then(doc => {
    for (const b of doc.blocks) {
      if (b.type === 'chapter') chapters.push({...b, blocks:[]});
      else chapters[chapters.length - 1].blocks.push(b);
    }
    each('[data-read]', anchor => { anchor.href = href(anchor.dataset.read); });
    updateSaves();
    if (location.hash.startsWith('#read/')) route();
    if (dialog.open && ['contents','saved','library'].includes(panelName)) openPanel(panelName);
    refreshSearch();
  }).catch(() => {
    if (location.hash.startsWith('#read/')) {
      location.replace(readingURL + '#' + encodeURIComponent(location.hash.split('/')[1] || 'intro'));
    }
  });
  const api = window.NOIRE_API || 'https://newsatnoire.cxml42903.workers.dev';
  requestJSON(api + '/essays').then(items => {
    if (!Array.isArray(items)) return;
    deskEssays = items.filter(e => e && typeof e.title === 'string' && /^[a-z0-9-]+$/.test(e.slug) &&
      !features.some(f => e.slug === f.slug || e.title.trim().toLowerCase() === f.title.toLowerCase()));
    for (const e of deskEssays.slice(0,3)) {
      const article = document.createElement('article');
      article.className = 'essay-line';
      article.innerHTML = '<div><div class="caption">' + esc(e.category || 'Essay') + '</div><h3><a href="essay.html?e=' +
        encodeURIComponent(e.slug) + '">' + esc(e.title) + '</a></h3>' +
        (e.summary ? '<p class="essay-sub">' + esc(e.summary) + '</p>' : '') +
        '<div class="metadata"><span>By <strong>' + esc(e.author || 'The Editors') + '</strong></span></div></div>';
      $('#latest-grid').append(article);
    }
    refreshSearch();
  }).catch(() => {});
}

function storedKeys() {
  const keys = get('list', []);
  return new Set(Array.isArray(keys) ? keys.filter(id => validKeys.includes(id)) : []);
}
let saved = storedKeys();

let size=get('size',1.23), current='', toastTimer, searchTerm='';
const part=id=>chapters.find(x=>x.id===id);
const label=id=>featureById(id)?.title || part(id)?.title || 'The Closed Exit';
const href=id=>'#read/'+(id==='book'?'intro':id);
const minutes=ch=>Math.max(1,Math.round(ch.blocks.map(b=>b.text).join(' ').split(/\s+/).length/245));
const saveButton=id=>'<button class="ico save" data-save="'+id+'">'+icon('save')+'</button>';
function updateSaves(){
  each('[data-save]',el=>{
    const id=el.dataset.save, on=saved.has(id);
    el.setAttribute('aria-pressed',String(on));
    el.title=(on?'Remove from reading list':'Save to reading list')+' · '+label(id);
    el.setAttribute('aria-label',el.title);
  });
  $('.right [data-panel=saved]').classList.toggle('has-saved',!!saved.size);
}
function toast(text){
  clearTimeout(toastTimer);$('#toast').textContent=text;$('#toast').classList.add('shown');
  toastTimer=setTimeout(()=>$('#toast').classList.remove('shown'),2400);
}
each('i[data-icon]',el=>el.innerHTML=icon(el.dataset.icon));
const dialog=$('#panel'), body=$('#panel-body');
let panelName='';
function row(id,excerpt='',index=null){
  const essay = featureById(id);
  if (essay) return essayRow(essay);
  const ch=part(id);
  return '<div class="row"><a href="'+href(id)+(index===null?'':'/'+index)+'"><span class="mini">'+(ch?.num|| (ch?'The Closed Exit':'Monograph'))+'</span><span class="title">'+esc(label(id))+'</span>'+(excerpt?'<small>'+esc(excerpt)+'</small>':'')+'</a>'+(panelName==='saved'?saveButton(id):'<time>'+(ch?minutes(ch):75)+' min</time>')+'</div>';
}
function contents(){
  return chapters.length ? chapters.map(ch=>row(ch.id)).join('') : '<a class="link" href="closed-exit.html">Open the full chapter index</a>';
}
const pdf='<a class="link" href="assets/the-closed-exit.pdf" download="The Closed Exit.pdf">'+icon('download')+'Download PDF · 55 pages</a>';
const searchText=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function results(q){
  let html='', term=searchText(q.trim());
  if(!term)html='<p class="help">Browse the inaugural issue</p>'+contents();
  else{
    if(searchText('The Closed Exit Racialisation, Emancipation, and the Making of Anti-Blackness 1C 2026').includes(term))html+=row('book');
    for(const ch of chapters){
      if(searchText(ch.title+' '+ch.num).includes(term)){html+=row(ch.id);continue}
      let i=ch.blocks.findIndex(b=>searchText(b.text).includes(term));
      if(i<0)continue;
      const text=ch.blocks[i].text,k=searchText(text).indexOf(term),start=Math.max(0,k-48);
      html+=row(ch.id,(start?'…':'')+text.slice(start,start+125).trim()+(start+125<text.length?'…':''),i);
    }
  }
  html+=findEssays(term);
  $('#matches').innerHTML=html||'<p class="prose">No passages found. Try “Rome”, “freedom” or “Timbuktu”.</p>';
}
const menu='<nav aria-label="Menu"><a href="#home">Front Page</a><a href="essays.html">Essays</a><a href="literature.html">Literature</a><button data-panel="contents">All chapters</button><button data-panel="library">Research Library</button><button data-action="audio">Audio</button><button data-panel="saved">Reading list</button><button data-panel="about">About</button><a href="newsletter.html">Subscribe</a><a href="write.html">Writers’ Desk</a></nav>';
function openPanel(name){
  panelName=name;
  dialog.className=name==='menu'?'drawer':'';
  $('#ptitle').textContent={menu:'News At Noire',library:'Research Library',contents:'All chapters',saved:'Reading list',search:'Search the journal',about:'About the journal',subscribe:'The Noire Dispatch'}[name];
  if(name==='menu')body.innerHTML=menu;
  if(name==='contents')body.innerHTML='<div class="help">The Closed Exit · By 1C · 75 min read</div>'+contents()+pdf;
  if(name==='library')body.innerHTML='<p class="kicker">Monograph · 2026</p><div class="panel-cover"><img src="assets/closed-exit-cover.webp" alt=""><div><h3>The Closed Exit</h3><p class="prose">Racialisation, Emancipation, and the Making of Anti-Blackness</p><p class="help">1C · 55 pages</p></div></div><div class="actions"><a href="#read/intro" class="btn">'+icon('book')+'Read</a><button class="btn outline" data-panel="contents">All chapters</button>'+saveButton('book')+'</div>'+pdf;
  if(name==='library')body.insertAdjacentHTML('beforeend', features.map(f =>
    '<div class="library-entry"><p class="kicker">'+esc(f.category)+' · '+esc(f.author)+'</p><h3><a href="'+f.slug+'.html">'+esc(f.title)+'</a></h3>'+
    '<p class="help">'+esc(f.subtitle)+'</p><div class="actions"><a href="'+f.slug+'.html" class="btn">'+icon('book')+'Read</a>'+saveButton(f.key)+'</div>'+
    '<a class="link" href="assets/'+f.slug+'.pdf" download="'+esc(f.title)+'.pdf">'+icon('download')+'Download PDF · '+f.pages+' pages</a></div>'
  ).join('')+'<a class="link" href="library.html">Visit the Research Library</a>');
  if(name==='about')body.innerHTML='<img src="assets/closed-exit-cover.webp" class="about-art" alt=""><p class="pull">“A home for essays, history, and criticism that take the long view of freedom.”</p><p class="prose">News At Noire is an independent journal of Black political thought, history and culture. Our inaugural issue features <em>The Closed Exit</em> by 1C, <em>How Black People Should Address Racism</em> by Bantu and <em>Against the Virtue of Weakness</em> by Rell.</p><div class="actions"><button class="btn" data-panel="contents">Explore the issue</button><a class="btn outline" href="newsletter.html">Subscribe</a></div>';
  if(name==='saved')body.innerHTML=saved.size?'<p class="help">Saved on this device</p>'+[...saved].map(id=>row(id)).join(''):'<p class="prose">Your reading list is empty. Select the bookmark beside an essay or chapter to keep it here.</p><button class="link" data-panel="contents">Browse all chapters</button>';
  if(name==='search'){
    body.innerHTML='<div class="field">'+icon('search')+'<input type="search" aria-label="Search titles and passages" id="query" placeholder="Search titles and passages…" autocomplete="off"></div><div id="matches" aria-live="polite"></div>';
    indexEssays();searchTerm='';results('');$('#query').oninput=e=>{searchTerm=e.target.value.trim();results(searchTerm)};
  }
  if(!chapters.length)body.querySelectorAll('a[href^="#read/"]').forEach(a=>{
    a.href=readingURL+'#'+a.hash.split('/')[1];
  });
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;updateSaves();
  (name==='search'?$('#query'):$('.panel-top button')).focus({preventScroll:true});
}
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
function read(ch,index){
  const next=chapters[chapters.indexOf(ch)+1];
  const controls='<div class="read-tools"><div class="wrap"><button class="text-btn" data-panel="contents">'+icon('contents')+'All chapters</button><span class="tools-title">The Closed Exit</span><div class="toolgroup"><button class="ico" data-action="smaller" aria-label="Decrease text size">A−</button><button class="ico" data-action="larger" aria-label="Increase text size">A+</button><button class="ico" data-action="audio" aria-label="Listen to The Closed Exit">'+icon('headphones')+'</button>'+saveButton(ch.id)+'</div></div><div class="progress"></div></div>';
  const copy=ch.blocks.map((b,n)=>{
    const tag=b.type==='h'?'h2':'p';
    let s=esc(b.text);
    if(n===index&&searchTerm){
      const at=searchText(b.text).indexOf(searchText(searchTerm));
      if(at>=0)s=esc(b.text.slice(0,at))+'<mark>'+esc(b.text.slice(at,at+searchTerm.length))+'</mark>'+esc(b.text.slice(at+searchTerm.length));
    }
    return '<'+tag+' id="p'+n+'">'+s+'</'+tag+'>'
  }).join('');
  $('#reader').innerHTML=controls+'<div class="reading-page"><div class="kicker"><span class="line"></span>The Closed Exit'+(ch.num?'<span class="diamond"></span>'+ch.num:'')+'</div><h1>'+esc(ch.title)+'</h1><div class="metadata"><span>By <strong>1C</strong></span><b></b><span>'+minutes(ch)+' min read</span><b></b><span>2026</span></div><div class="copy">'+copy+'</div><div class="next"><div class="row"><a href="'+(next?href(next.id):'#home')+'"><span class="mini">'+(next?'Up next':'End of the monograph')+'</span><span class="title">'+(next?esc(next.title):'Return to the front page')+'</span></a></div></div><div style="margin-top:1.5rem">'+pdf+'</div></div>';
  $('.copy').style.setProperty('--size',size+'rem');
  document.title=ch.title+' — The Closed Exit · News At Noire';
}
function progress(){
  if(!current)return;
  const bar=$('.progress');if(!bar)return;
  const end=$('.next').getBoundingClientRect().top+scrollY-innerHeight;
  bar.style.width=Math.min(100,scrollY/Math.max(1,end)*100)+'%';
}
function route(){
  if(dialog.open)dialog.close();
  let [page,id,n]=location.hash.slice(1).split('/');
  const ch=page==='read'?part(id):null;
  if(page==='read'&&!chapters.length)return;
  current=ch?.id||'';
  document.body.classList.toggle('reading',!!ch);
  $('#home').hidden=!!ch;$('#reader').hidden=!ch;
  if(ch)read(ch,Number(n));
  else document.title='News At Noire — A Journal of Black Political Thought';
  each('[data-page]',a=>{
    if(a.dataset.page===(page==='essays'?'essays':'home'))a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  updateSaves();
  const place=()=>{
    if(ch&&n!==undefined&&Number.isInteger(Number(n))&&document.getElementById('p'+n))document.getElementById('p'+n).scrollIntoView();
    else if(page==='essays')$('#essays').scrollIntoView();
    else if(page!=='main')scrollTo(0,0);
    progress();
  };
  place();document.fonts.ready.then(place);
  if(location.hash)$('#main').focus({preventScroll:true});
  if(['about','saved','search','library','contents'].includes(page)) {
    openPanel(page);
    if(page==='search'){
      const q=new URLSearchParams(location.search).get('q')||'';
      $('#query').value=q;searchTerm=q;results(q);
    }
    history.replaceState(null,'',location.pathname);
  }
}
window.addEventListener('scroll',progress,{passive:true});
window.addEventListener('hashchange',route);
const audio=$('#audio');
const time=s=>!Number.isFinite(s)?'0:00':Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function showTime(){
  $('#elapsed').textContent=time(audio.currentTime);
  $('#duration').textContent=time(audio.duration);
  $('#seek').value=audio.duration?audio.currentTime/audio.duration*1000:0;
  $('#seek').setAttribute('aria-valuetext',time(audio.currentTime)+' of '+time(audio.duration));
}
function audioIcon(){
  $('#play').innerHTML=icon(audio.paused?'play':'pause');
  $('#play').setAttribute('aria-label',audio.paused?'Play':'Pause');
}
function playAudio(){
  if(!audio.src||audio.error)audio.src=narration;
  $('#playing').textContent='Loading narration…';
  audio.play().catch(e=>{if(e.name!=='AbortError')$('#playing').innerHTML='<a href="closed-exit.html" target="_blank" rel="noopener">Listen on News At Noire</a>';audioIcon()});
}
audio.addEventListener('playing',()=>{$('#playing').textContent='Audio edition · 1C';audioIcon()});
audio.addEventListener('pause',audioIcon);audio.addEventListener('timeupdate',showTime);audio.addEventListener('loadedmetadata',showTime);
$('#seek').oninput=e=>{if(Number.isFinite(audio.duration))audio.currentTime=audio.duration*e.target.value/1000};
document.addEventListener('click',e=>{
  const a=e.target.closest('a');
  if(a&&a.getAttribute('href')?.startsWith('#')&&!e.ctrlKey&&!e.metaKey){
    if(dialog.open)dialog.close();
    if(a.hash===location.hash){e.preventDefault();route()}
    return;
  }
  const b=e.target.closest('button');
  if(!b)return;
  if(b.dataset.panel)return openPanel(b.dataset.panel);
  if(b.dataset.save){
    const id=b.dataset.save;
    if(saved.has(id))saved.delete(id);else saved.add(id);
    set('list',[...saved]);updateSaves();
    if(dialog.open&&panelName==='saved')openPanel('saved');
    if(!dialog.open)toast(saved.has(id)?'Saved to your reading list':'Removed from your reading list');
    return;
  }
  const action=b.dataset.action;
  if(action==='dismiss'){
    $('#breaking').hidden=true;
    set('dismissed', bulletin);
  }
  if(action==='close')dialog.close();
  if(action==='larger'||action==='smaller'){
    size=Math.max(1,Math.min(1.75,size+(action==='larger' ? .1 : -.1)));
    set('size',size);$('.copy').style.setProperty('--size',size+'rem');progress();
  }
  if(action==='audio'){
    if(dialog.open)dialog.close();
    $('#player').hidden=false;document.body.classList.add('listening');
    if(audio.paused)playAudio();else $('#play').focus({preventScroll:true});
  }
  if(action==='play')audio.paused?playAudio():audio.pause();
  if(action==='stop'){audio.pause();$('#player').hidden=true;document.body.classList.remove('listening')}
  if(action==='rewind'&&audio.duration)audio.currentTime=Math.max(0,audio.currentTime-15);
  if(action==='speed'){const rates=[1,1.25,1.5,1.75,2,.75];audio.playbackRate=rates[(rates.indexOf(audio.playbackRate)+1)%rates.length];b.textContent=audio.playbackRate+'×'}
});

const bulletin = $('[data-cms="breaking-message"]').textContent.trim();
if (bulletin && !bulletin.includes('appears here') && get('dismissed', '') !== bulletin) {
  $('#breaking').hidden=false;
}
window.addEventListener('pageshow', () => { saved=storedKeys();updateSaves(); });
route();
loadJournal();
})();
