// Deterministic local guide. No network, generative model, or hidden data access.
export function guideReply(text, lookup=()=>[]){
  const q=String(text).trim(), lower=q.toLowerCase();
  const match=q.match(/^(?:find|search(?: for)?|look up)\s+(anime|games?|titles?)\s*[:\-]?\s*(.*)$/i);
  if(match){
    const term=match[2].trim();
    if(!term)return 'Type a title or keyword after “Find anime:” or “Find games:”.';
    const kind=/^anime$/i.test(match[1])?'anime':/^games?$/i.test(match[1])?'games':null;
    const seen=new Set();
    const matches=lookup(term).filter(item=>item&&typeof item.name==='string'&&(!kind||item.kind===kind)).filter(item=>{const key=item.kind+':'+item.name.toLowerCase();if(seen.has(key))return false;seen.add(key);return true;}).slice(0,8);
    if(!matches.length)return 'No matching titles were found in Zentra’s current catalog. Try a shorter title or another keyword.';
    return 'Here are matches from your current Zentra catalog:\n\n'+matches.map((item,i)=>(i+1)+'. '+item.name+(item.meta?' — '+item.meta:'')).join('\n')+'\n\nUse the '+(kind==='games'?'Games':kind==='anime'?'Anime':'homepage search')+' section to open a title. Catalog matches do not guarantee playback availability.';
  }
  if(/\b(theme|appearance|customiz|customis|accent|glass)\w*/.test(lower))return 'Open Settings → Theme Studio to create a named theme with an accent color and a Soft, Clear or Deep glass finish. Appearance contains the built-in presets and motion options. Homepage lets you choose Standard, Compact or Minimal layouts.';
  if(/\b(sound|audio|volume|startup|music)\b/.test(lower))return 'Open Settings → Audio. Glass Signature is the default startup soundtrack. Select a preset, use Preview to listen, and adjust the volume or turn startup sound off. Clicking the entrance logo starts the intro and soundtrack together when browser permissions allow.';
  if(/\b(sync|cloud|backup|restore)\b/.test(lower))return 'Settings → Sync lets signed-in members manually save or restore selected preferences and favorites after private cloud storage is configured. Settings → Data & privacy also has local library backup controls. Watch history and private media URLs are not included in the cloud snapshot.';
  if(/\b(account|privacy|password|guest|member|security|cookie|delete)\w*/.test(lower))return 'Guests may use ordinary features. Zentra AI requires a verified administrator account. Members can choose a display name and use account controls in Settings → Profile and Security. You can manage cookies in Data & privacy, delete your account, or control chat history using Privacy & history here. Never share passwords or private information. Email ownership must be confirmed for administrator AI access.';
  if(/\b(favorite|favourite|collection|library|watch history)\w*/.test(lower))return 'Anime favorites are under Videos → My Favorites. Games has its own favorites section. Your library and watch progress stay on this device unless you explicitly use the relevant backup or sync controls.';
  if(/\b(pulse|update|release|version|changelog)\w*/.test(lower))return 'Select the bell in the top bar to open Zentra Pulse. It shows release notes and lets you mark updates as read.';
  if(/^(hi|hello|hey|help|what can you do)[!.? ]*$/i.test(q))return 'Welcome to the Zentra local guide. I can look up titles in the current catalog and explain themes, sound, favorites, accounts, privacy, Sync and Pulse.\n\nTry “Find anime: action” or “How do I change the startup sound?”';
  return 'A general-purpose AI model is not connected to Zentra yet. This preview is a local, rule-based guide, so I cannot reliably answer that question. I can help with catalog searches and Zentra settings instead.';
}
