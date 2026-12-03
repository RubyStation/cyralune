// Episode artwork metadata from TVmaze, CC BY-SA. https://www.tvmaze.com/api#licensing
export function tvmazeShowId(raw) {
  return typeof raw==='string' ? raw.trim().match(/^https?:\/\/(?:www\.)?tvmaze\.com\/shows\/([1-9]\d*)(?:\/[a-z0-9-]+)?\/?$/i)?.[1]||null : null;
}

export function episodeTitleKey(value) {
  return typeof value==='string'?value.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,''):'';
}

export function trustedEpisodeImage(raw) {
  return typeof raw==='string' && /^https:\/\/static\.tvmaze\.com\/uploads\/images\/[a-z_]+\/\d+\/\d+\.(?:jpe?g|png|webp)$/i.test(raw.trim())?raw.trim():'';
}

export function matchEpisodeImage(titles,number,records,season=null,episodeInSeason=null) {
  if(!Array.isArray(titles)||!Array.isArray(records))return '';
  const key=episodeTitleKey(titles[number-1]);
  if(!key)return '';
  const same=records.filter(r=>episodeTitleKey(r?.name)===key&&r.type!=='special');
  const duplicate=titles.filter(t=>episodeTitleKey(t)===key).length>1;
  const exact=same.filter(r=>Number.isInteger(season)&&Number.isInteger(episodeInSeason)&&r.season===season&&r.number===episodeInSeason);
  const matched=exact.length===1?exact[0]:same.length===1&&!duplicate?same[0]:null;
  return matched?trustedEpisodeImage(matched.image?.medium)||trustedEpisodeImage(matched.image?.original):'';
}
