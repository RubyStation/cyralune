(() => {
  'use strict';
  const name='zentra_privacy_choice',value='v10_acknowledged',days=180;
  const secure=location.protocol==='https:'?'; Secure':'';
  function read(){try{return document.cookie.split(';').some(part=>part.trim()===name+'='+value);}catch{return false;}}
  function save(){try{document.cookie=name+'='+value+'; Max-Age='+days*86400+'; Path=/; SameSite=Lax'+secure;}catch{}}
  function forget(){try{document.cookie=name+'=; Max-Age=0; Path=/; SameSite=Lax'+secure;}catch{}}
  const notice=document.createElement('aside');notice.className='zentra-consent';notice.hidden=true;
  notice.setAttribute('aria-labelledby','zentra-consent-title');
  notice.innerHTML='<h2 id="zentra-consent-title">Your privacy choices</h2><p>Zentra uses browser storage to remember your library and preferences. You can also allow one cookie to remember that you have read this notice for 180 days. This cookie does not track you.</p><p>External content may have separate privacy practices. Read our <a href="./privacy.html" target="_blank" rel="noopener">Privacy Policy &amp; Terms of Use</a>.</p><div class="zentra-consent-actions"><button type="button" data-choice="save">Agree &amp; remember</button><button type="button" data-choice="skip">Continue without cookie</button></div>';
  document.body.append(notice);
  let dismissed=false,requested=false;
  function show(){notice.hidden=false;}
  function initial(){if(!dismissed&&(requested||!read())&&!document.getElementById('zentra-startup'))show();}
  notice.querySelector('[data-choice="save"]').addEventListener('click',()=>{save();dismissed=true;requested=false;notice.hidden=true;});
  notice.querySelector('[data-choice="skip"]').addEventListener('click',()=>{forget();dismissed=true;requested=false;notice.hidden=true;});
  document.querySelectorAll('[data-zentra-cookie-settings]').forEach(button=>button.addEventListener('click',()=>{requested=true;dismissed=false;show();notice.querySelector('button')?.focus();}));
  const observer=new MutationObserver(()=>{if(!document.getElementById('zentra-startup')){observer.disconnect();initial();}});
  observer.observe(document.body,{childList:true});
  if(document.readyState==='complete')initial();else window.addEventListener('load',initial,{once:true});
})();