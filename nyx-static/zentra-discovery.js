/* Local universal search; no network calls, no new catalog items. */
(() => {
  'use strict';
  const home=document.querySelector('.zentra-home');
  const form=document.querySelector('#zentra-search');
  const input=document.querySelector('#zentra-query');
  const panel=document.querySelector('#zentra-results');
  if(!home||!form||!input||!panel)return;
  let results=[], selected=-1;
  const normalize=s=>String(s).normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase().trim();
  function close(){panel.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');selected=-1;}
  function show(){panel.hidden=false;input.setAttribute('aria-expanded','true');}
  function rank(item,q){const n=normalize(item.name);return n===q?0:n.startsWith(q)?1:n.includes(q)?2:3;}
  function find(){
    const query=input.value.trim();
    results=[];selected=-1;panel.replaceChildren();input.removeAttribute('aria-activedescendant');
    if(!query){close();return;}
    const request={query,results:[]};
    document.dispatchEvent(new CustomEvent('zentra:search',{detail:request}));
    const seen=new Set();
    results=request.results.filter(item=>{
      const key=item.kind+':'+normalize(item.name);
      if(seen.has(key))return false;seen.add(key);return true;
    }).sort((a,b)=>rank(a,normalize(query))-rank(b,normalize(query))||a.name.localeCompare(b.name)).slice(0,10);
    if(!results.length){
      const p=document.createElement('p');p.className='zentra-empty';p.textContent='No matching anime or games in your library.';panel.append(p);
    }
    results.forEach((item,i)=>{
      const button=document.createElement('button');button.type='button';button.className='zentra-result';button.dataset.kind=item.kind;
      button.id='zentra-result-'+i;button.setAttribute('role','option');button.setAttribute('aria-selected','false');button.tabIndex=-1;
      const icon=document.createElement('span');icon.className='zentra-result-symbol';icon.textContent=item.kind==='anime'?'▷':'◇';icon.setAttribute('aria-hidden','true');
      const copy=document.createElement('span');copy.className='zentra-result-copy';
      const name=document.createElement('strong');name.textContent=item.name;
      const meta=document.createElement('small');meta.textContent=item.meta||'In your collection';
      copy.append(name,meta);
      const kind=document.createElement('span');kind.className='zentra-result-kind';kind.textContent=item.kind==='anime'?'Anime':'Games';
      button.append(icon,copy,kind);button.addEventListener('click',()=>open(item));panel.append(button);
    });
    show();
  }
  function open(item){
    close();
    const anime=item.kind==='anime';
    const target=document.querySelector(anime?'#anime-query':'#games-query');
    if(!target)return;
    location.hash=anime?'#anime':'#games';
    target.value=item.name;
    if(anime)document.querySelector('#anime-search-form')?.requestSubmit();
    else target.dispatchEvent(new Event('input',{bubbles:true}));
    input.blur();
  }
  function highlight(index){
    selected=(index+results.length)%results.length;
    panel.querySelectorAll('.zentra-result').forEach((node,i)=>{
      node.classList.toggle('is-selected',i===selected);node.setAttribute('aria-selected',String(i===selected));
      if(i===selected){input.setAttribute('aria-activedescendant',node.id);node.scrollIntoView({block:'nearest'});}
    });
  }
  form.addEventListener('submit',e=>{e.preventDefault();if(panel.hidden)find();if(results.length)open(results[Math.max(0,selected)]);});
  input.addEventListener('input',find);
  input.addEventListener('focus',()=>{if(input.value.trim())find();});
  input.addEventListener('keydown',e=>{
    if(e.key==='Escape'){close();return;}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      if(panel.hidden)find();
      if(!results.length)return;
      e.preventDefault();highlight(selected<0?(e.key==='ArrowDown'?0:results.length-1):selected+(e.key==='ArrowDown'?1:-1));
    }
  });
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.zentra-discovery'))close();});
  document.addEventListener('focusin',e=>{if(!e.target.closest('.zentra-discovery'))close();});
  document.addEventListener('keydown',e=>{
    if(!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!=='k'||document.querySelector('dialog[open],#zentra-startup'))return;
    e.preventDefault();
    if(document.documentElement.dataset.zsSearch==='off')form.closest('.zentra-discovery')?.classList.add('zs-temporary-search');
    if(home.hidden){location.hash='#home';requestAnimationFrame(()=>requestAnimationFrame(()=>input.focus()));}
    else input.focus();
  });
  function refreshPortalCounts(){
    const counts={};
    document.dispatchEvent(new CustomEvent('zentra:portal-counts',{detail:counts}));
    const anime=home.querySelector('[data-count="anime"]');
    const games=home.querySelector('[data-count="games"]');
    if(anime&&Number.isInteger(counts.anime))anime.textContent=counts.anime+' anime '+(counts.anime===1?'title':'titles');
    if(games&&Number.isInteger(counts.games))games.textContent=counts.games+' games · '+counts.playable+' playable';
  }
  refreshPortalCounts();
  document.addEventListener('DOMContentLoaded',refreshPortalCounts,{once:true});
  window.addEventListener('load',refreshPortalCounts,{once:true});

  // Portal links navigate directly without the animated veil.
  new MutationObserver(()=>{if(home.hidden)close();else refreshPortalCounts();}).observe(home,{attributes:true,attributeFilter:['hidden']});
})();
