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
    if(home.hidden){location.hash='#home';requestAnimationFrame(()=>requestAnimationFrame(()=>input.focus()));}
    else input.focus();
  });
  // Use the already-installed official transparent logo for all three portals.
  const portalLogo=new Image();
  portalLogo.onload=()=>home.querySelectorAll('.zentra-portal-logo').forEach(img=>{
    img.src=portalLogo.src;img.classList.remove('zentra-portal-fallback');
  });
  portalLogo.src='./assets/zentra-mark-transparent.png';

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

  // Brief expanding colored surface, route change under cover, then fade out.
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let entering=false;
  home.querySelectorAll('a.zentra-portal[href]').forEach(link=>link.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    if(reduced.matches||document.documentElement.classList.contains('low-data-mode')||typeof link.animate!=='function')return;
    event.preventDefault();
    if(entering)return;
    entering=true;close();
    const target=link.hash;
    const oldHash=location.hash;
    const rect=link.getBoundingClientRect();
    const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
    const radius=Math.hypot(Math.max(Math.abs(x),Math.abs(innerWidth-x)),Math.max(Math.abs(y),Math.abs(innerHeight-y)))+40;
    const veil=document.createElement('div');
    veil.className='zentra-portal-entrance';veil.setAttribute('aria-hidden','true');
    veil.style.setProperty('--zx',x+'px');veil.style.setProperty('--zy',y+'px');
    veil.style.setProperty('--zc',link.dataset.kind==='games'?'#37a9ff':'#ff921f');
    document.body.append(veil);
    const start='circle(0px at '+x+'px '+y+'px)';
    const end='circle('+radius+'px at '+x+'px '+y+'px)';
    let timer=0,finished=false;
    function cleanup(){if(finished)return;finished=true;clearTimeout(timer);veil.remove();entering=false;}
    timer=setTimeout(()=>{if(!home.hidden||location.hash===oldHash)location.hash=target;cleanup();},1200);
    veil.animate([{clipPath:start},{clipPath:end}],{duration:300,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'}).finished.then(()=>{
      if(finished)return;
      if(!home.hidden&&location.hash===oldHash)location.hash=target;
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if(finished)return;
        veil.animate([{opacity:1},{opacity:0}],{duration:260,easing:'ease-out',fill:'forwards'}).finished.then(cleanup,cleanup);
      }));
    },()=>{if(!finished&&location.hash===oldHash)location.hash=target;cleanup();});
  }));
  new MutationObserver(()=>{if(home.hidden)close();else refreshPortalCounts();}).observe(home,{attributes:true,attributeFilter:['hidden']});
})();
