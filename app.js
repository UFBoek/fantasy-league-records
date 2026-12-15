const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const app=$('#app'), DATA={};
const fileMap={league:'league_history',leagueSettings:'league_settings',games:'games',standingsCareer:'standings_career',standingsSeasons:'standings_seasons',allPlayCareer:'all_play_career',allPlaySeasons:'all_play_seasons',luckSeasons:'luck_seasons',playoffs:'playoffs',playoffCareer:'playoff_career',h2h:'h2h',rivalries:'rivalries',streaks:'streaks',records:'records',playerLog:'player_game_log',playerCareers:'player_careers',playerSeasons:'player_seasons',franchiseCareer:'franchise_player_career',franchiseSeason:'franchise_player_season',positions:'franchise_positions',leaders:'franchise_player_leaders',draftPicks:'draft_picks',draftAudit:'draft_pick_outcomes_audit',draftValue:'draft_value',trades:'trades',tradeSides:'trade_sides',tradeAssets:'trade_assets',tradeLineage:'trade_lineage',transactions:'transactions',waiver:'waiver_fa',teamSeasonMaster:'team_season_master',currentStandings:'current_standings_web',currentRoster:'current_roster',currentPicks:'current_future_picks',currentAssets:'current_team_assets',weeklyRosters:'weekly_full_rosters',weeklyRanks:'weekly_scoring_ranks',websiteStreaks:'website_streaks',singleSeasonRecords:'single_season_records',teamSeasonTop3:'team_season_top3',completedAccomplishments:'completed_accomplishments',allGames:'all_games',raValues:'rosteraudit_values',marketHistory:'dynasty_market_history',rosterSeason:'roster_season_sleeper',waiverNames:'waiver_player_names'};
const JACK_ID=1,HAYDEN_ID=6;
const FIG_RECORD_EXCLUSION_KEY='fig-record-exclusions-v1';
const figRecordExcluded=new Set();
try {
 const saved=JSON.parse(localStorage.getItem(FIG_RECORD_EXCLUSION_KEY)||'[]');
 if(Array.isArray(saved))saved.forEach(id=>{if(+id===JACK_ID||+id===HAYDEN_ID)figRecordExcluded.add(+id)});
} catch(e) { /* Storage may be disabled; toggles still work for this visit. */ }
let figRecordViewSelection='Regular Season';
function figRecordAllowed(id){return !figRecordExcluded.has(Number(id))}
function figRecordFilter(rows,key='franchise_id'){return rows.filter(x=>figRecordAllowed(x[key]))}
function figRecordToggleHtml(){
 return '<div class="fig-record-exclusions" role="group" aria-label="Exclude teams from record rankings">'+
  [JACK_ID,HAYDEN_ID].map(id=>{
   const name=id===JACK_ID?'BOEK':'HAYDEN',excluded=figRecordExcluded.has(id);
   return '<button type="button" class="fig-record-exclusion-toggle'+(excluded?' is-excluded':'')+
    '" data-record-exclude="'+id+'" aria-pressed="'+excluded+'" aria-label="'+
    (excluded?'Turn on ':'Turn off ')+name+' records">'+
    '<span class="fig-record-toggle-indicator" aria-hidden="true">'+(excluded?'×':'✓')+'</span>'+
    '<span>'+(excluded?'TURN ON ':'TURN OFF ')+name+' RECORDS</span></button>';
  }).join('')+'</div>';
}
function figWireRecordToggles(){
 $$('.fig-record-exclusion-toggle').forEach(button=>{
  button.addEventListener('click',()=>{
   const id=Number(button.dataset.recordExclude);
   if(id!==JACK_ID&&id!==HAYDEN_ID)return;
   if(figRecordExcluded.has(id))figRecordExcluded.delete(id);else figRecordExcluded.add(id);
   try{localStorage.setItem(FIG_RECORD_EXCLUSION_KEY,JSON.stringify([...figRecordExcluded]))}catch(e){}
   route();
  });
 });
}

const OWNER_DISPLAY_BY_ID={1:'Boek',2:'Fru',3:'Fromm',4:'Sack',5:'Leyton',6:'Hayden',7:'Line',8:'Winston',9:'CamNol',10:'James'};
// Permanent, franchise-ID keyed images; independent of Sleeper refreshes.
const OWNER_AVATAR_BY_ID={1:'assets/avatars/boek.webp',2:'assets/avatars/fru.webp',3:'assets/avatars/fromm.webp',4:'assets/avatars/sack.webp',5:'assets/avatars/leyton.webp',6:'assets/avatars/hayden-2026.svg',7:'assets/avatars/line.webp',8:'assets/avatars/winston.webp',9:'assets/avatars/camnol.webp',10:'assets/avatars/james.webp'};
// Direct read-only Sleeper CDN headshots. Avoid fetching the entire NFL player
// directory for page views; archived player logs already provide each player ID.
// A visible initials tile remains when a player is retired, ID is a defense,
// or Sleeper has no image available.
function playerHeadshot(id,name,cls='fig-nfl-photo'){
 const safeId=String(id??'').trim();
 const visible=String(name||'').trim();
 const letters=visible.split(/\s+/).filter(Boolean).slice(0,2).map(p=>p[0]).join('').toUpperCase()||'NFL';
 const src=/^[0-9]{1,12}$/.test(safeId)&&safeId!=='0'
   ? 'https://sleepercdn.com/content/nfl/players/thumb/'+safeId+'.jpg' : '';
 return `<span class="fig-nfl-photo ${esc(cls)}" aria-hidden="true"><span class="fig-nfl-photo-fallback">${esc(letters)}</span>${src?`<img src="${src}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">`:''}</span>`;
}
function playerLink(id,name,cls='fig-player-person'){
 return `<a class="${cls}" href="#/player/${encodeURIComponent(id)}">${playerHeadshot(id,name)}<span class="fig-player-person-name">${esc(name)}</span></a>`;
}
// Capturing image failures prevents broken-image icons without retry storms.
document.addEventListener('error',event=>{
 const img=event.target;
 if(img?.tagName==='IMG'&&img.closest?.('.fig-nfl-photo'))img.remove();
},true);
window.playerHeadshot=playerHeadshot;
// Team title pennants are derived from completed championship games, not
// hard-coded title counts, so the banner automatically tracks league history.
function figTeamChampionshipBanners(id){
 const seasons=[...new Set((DATA.games||[])
  .filter(g=>g.game_type==='Playoffs'&&Number(g.playoff_round)===3&&
   Number(g.matchup_id)===1&&Number(g.winner_franchise_id)===Number(id))
  .map(g=>Number(g.season)))].filter(Number.isInteger).sort((a,b)=>a-b);
 if(!seasons.length)return '';
 return '<div class="fig-team-championships" aria-label="'+
  seasons.length+' league championship'+(seasons.length===1?'':'s')+'">'+
  seasons.map(year=>'<span class="fig-team-banner-wrap"><a class="fig-team-banner" href="#/playoffbracket/'+year+
   '" aria-label="'+year+' league championship, view playoff bracket">'+
   '<span class="fig-team-banner-league">FIG LEAGUE</span>'+
   '<span class="fig-team-banner-emblem" aria-hidden="true">★</span>'+
   '<strong>'+year+'</strong>'+
   '<span class="fig-team-banner-label">CHAMPIONS</span>'+
   '</a></span>').join('')+'</div>';
}
function ownerAvatar(id,cls){const url=OWNER_AVATAR_BY_ID[+id];return url?`<img class="${cls}" src="${url}" alt="${esc(displayOwnerName('',id))} avatar" loading="lazy" decoding="async">`:`<div class="${cls}" aria-label="No avatar available"></div>`;}
const OWNER_DISPLAY_BY_RAW={jackboek1:'Boek',jackboek:'Boek',mattboek21:'Fru',mattboek:'Fru',eph99:'Fromm',Jdub95:'Sack',jdub95:'Sack',lbracke:'Leyton',HaydenM:'Hayden',haydenm:'Hayden',LionelColl:'Line',lionelcoll:'Line',Wincollins2:'Winston',wincollins2:'Winston',nolanfm13:'CamNol',nolanfm:'CamNol',Jamest33:'James',jamest33:'James'};
function displayOwnerName(name,id){return OWNER_DISPLAY_BY_ID[+id]||OWNER_DISPLAY_BY_RAW[String(name||'')]||OWNER_DISPLAY_BY_RAW[String(name||'').toLowerCase()]||String(name||'')}
const money=n=>Number(n||0).toLocaleString(undefined,{maximumFractionDigits:2});
const pct=n=>`${Number(n||0).toFixed(1)}%`, num=n=>Number(n||0);
const initials=(name,id)=>displayOwnerName(name,id).replace(/[^A-Za-z0-9]/g,' ').split(/\s+/).filter(Boolean).map(x=>x[0]).join('').slice(0,3).toUpperCase();
const esc=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
function parseMaybeJSON(v){if(Array.isArray(v))return v;try{return JSON.parse(v)}catch{return v?[String(v)]:[]}}
async function load(keys){await Promise.all(keys.map(async k=>{if(DATA[k])return;const r=await fetch(`data/${fileMap[k]}.json`,k==='raValues'?{cache:'no-cache'}:undefined);if(!r.ok)throw new Error(`Could not load ${fileMap[k]}`);const payload=await r.json();if(k==='playerLog'){if(!Array.isArray(payload))throw new Error('Player Records data must be an array');DATA[k]=payload.map(x=>({...x,player_name:x.player_name||x.full_name||'',starter_points:x.starter_points??x.fantasy_points}));}else DATA[k]=payload}))}
function navActive(route){$$('.top-nav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')===`#/${route}`))}
function hero(eyebrow,title,copy,stats=[]){return `<section class="hero"><div class="eyebrow">${eyebrow}</div><h1>${title}</h1>${stats.length?`<div class="hero-strip">${stats.map(s=>`<div class="hero-stat"><div class="k">${s.value}</div><div class="l">${s.label}</div></div>`).join('')}</div>`:''}</section>`}
function section(title,body,note=''){return `<section class="section"><div class="section-head"><h2 class="section-title">${title}</h2>${note?`<div class="section-note">${note}</div>`:''}</div>${body}</section>`}
function cards(items){return `<div class="card-grid">${items.map((x,i)=>`<div class="card ${i===0?'dark':''}"><div class="card-label">${x.label}</div><div class="card-value">${x.value}</div><div class="card-sub">${x.sub||''}</div></div>`).join('')}</div>`}
function ownerBadges(id){return `${+id===JACK_ID?'<span class="identity-badge commish" title="Commissioner">C</span>':''}`}
// Show portraits on team links and featured leaders, not every passing mention.
function ownerName(name,id){return `<span class="fig-team-name">${esc(displayOwnerName(name,id))}${ownerBadges(id)}</span>`}
function ownerLink(name,id,detailHref=null){const pic=OWNER_AVATAR_BY_ID[+id]?ownerAvatar(id,'fig-team-avatar'):'';const href=detailHref||`#/team/${id}`;return `<a class="fig-owner-link${detailHref?' fig-owner-drilldown':''}" href="${esc(href)}"${detailHref?' title="View qualifying record or streak details"':''}><span class="fig-team-identity">${pic}<span class="fig-team-identity-name">${esc(displayOwnerName(name,id))}</span>${ownerBadges(id)}</span></a>`}
function humanMetric(m){const map={total_points:'Total points',average_points:'Points per start',highest_score:'Best game',starts:'Starts',games_125:'125+ games',games_150:'150+ games',games_175:'175+ games',games_180:'180+ games',games_190:'190+ games',games_200:'200+ games',games_225:'225+ games',games_250:'250+ games',games_275:'275+ games',games_300:'300+ games',point_differential:'Point differential',median_score:'Median score'};return map[m]||String(m||'').replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase())}
const bombLabelForScore=s=>num(s)>=50?'50 BOMBS':num(s)>=40?'40 BOMBS':num(s)>=30?'30 BOMBS':num(s)>=20?'20 BOMBS':num(s)>=0&&num(s)<10?'5 BOMBS':null;
// Career and season scoring-average records duplicate the corresponding total
// points leaderboards for completed, equal-length seasons. Keep underlying
// averages available as ordinary stats, but not as record-book categories.
function finalRecordSeasons(){
 const rows=DATA.teamSeasonMaster||[];
 const final=new Set(rows.filter(x=>String(x.season_complete).toLowerCase()==='true').map(x=>String(x.season)));
 // The league completion flag can stay false through the playoffs.
 for(const year of new Set(rows.map(x=>String(x.season)))){
  if(final.has(year))continue;
  const length=figSeasonWatchLength(Number(year),DATA.leagueSettings,[]);
  if(length && rows.filter(x=>String(x.season)===year).every(x=>Number(x.games)>=length))final.add(year);
 }
 return final;
}
const excludedSingleSeasonRecord=x=>x?.metric==='highest_weekly_score'||['All-Play Wins','150+ Point Games'].includes(String(x?.record_category||''));
const redundantScoreAverageRecord=x=>['Career Scoring Average','Season Scoring Average','Scoring Average'].includes(String(x?.record_category||x?.category||''));
function teamBombLeaderboard(view,season=null){
 const ids=DATA.standingsCareer||[];const out={};ids.forEach(x=>out[+x.franchise_id]={franchise_id:+x.franchise_id,owner_name:x.owner_name,b5:0,b20:0,b30:0,b40:0,b50:0});
 (DATA.playerLog||[]).forEach(x=>{if(season!==null&&String(x.season)!==String(season))return;if(view==='Regular Season'&&x.game_type!=='Regular Season')return;if(view==='Playoffs'&&x.game_type==='Regular Season')return;const z=out[+x.franchise_id];if(!z)return;const sc=num(x.starter_points);if(sc>=50)z.b50++;else if(sc>=40)z.b40++;else if(sc>=30)z.b30++;else if(sc>=20)z.b20++;else if(sc>=0&&sc<10)z.b5++});
 return Object.values(out);
}
function teamBombRecordRows(view){const lb=teamBombLeaderboard(view);const defs=[['5 BOMBS','b5'],['20 BOMBS','b20'],['30 BOMBS','b30'],['40 BOMBS','b40'],['50 BOMBS','b50']];const rows=[];defs.forEach(([category,key])=>{const ranked=[...lb].sort((a,b)=>b[key]-a[key]||a.franchise_id-b.franchise_id);let prev=null,rank=0;ranked.forEach((x,i)=>{if(prev===null||x[key]!==prev)rank=i+1;prev=x[key];rows.push({category,scoring_view:view,rank,record_holder:x.owner_name,value:x[key],franchise_id:x.franchise_id,metric:key})})});return rows}
function singleSeasonBombRows(){
 const complete=finalRecordSeasons();
 const defs=[['5 BOMBS','b5'],['20 BOMBS','b20'],['30 BOMBS','b30'],['40 BOMBS','b40'],['50 BOMBS','b50']];
 const raw=[];
 for(const season of complete){
  const lb=teamBombLeaderboard('Regular Season',season);
  defs.forEach(([record_category,key])=>lb.forEach(x=>raw.push({record_category,metric:key,season:+season,franchise_id:x.franchise_id,owner_name:x.owner_name,value:x[key]})));
 }
 // Single-season records are ranked ACROSS every franchise-season in league history,
 // not separately inside each season. This keeps team-page snapshots identical to the
 // full single-season record history page.
 const rows=[];
 defs.forEach(([record_category,key])=>{
  const ranked=raw.filter(x=>x.record_category===record_category).sort((a,b)=>num(b.value)-num(a.value)||num(b.season)-num(a.season)||num(a.franchise_id)-num(b.franchise_id));
  let prev=null,rank=0;
  ranked.forEach((x,i)=>{if(prev===null||!sameRecordValue(x.value,prev))rank=i+1;prev=x.value;rows.push({...x,rank})});
 });
 return rows;
}
function cleanTeamRecordRows(view){const excludedCategory=/career (highest|lowest) score/i;return (DATA.records||[]).filter(x=>!x.player_id&&!redundantScoreAverageRecord(x)&&(!x.scoring_view||x.scoring_view===view)&&!String(x.category||'').startsWith('Season ')&&!['games_100','games_180','games_190'].includes(String(x.metric||''))&&!/100\+ point games/i.test(String(x.category||''))&&!excludedCategory.test(String(x.category||''))).concat(teamBombRecordRows(view));}
function rankValue(rows,id,getter,descending=true){const sorted=[...rows].sort((a,b)=>descending?getter(b)-getter(a):getter(a)-getter(b));return sorted.findIndex(x=>+x.franchise_id===+id)+1}
function tiedRankLabel(rank,tied=false){return tied?`T${rank}`:`#${rank}`}
// Team snapshot: show outright #1, then shared T1, then #2/T2, etc.
function figTeamSnapshotRankCompare(a,b){
 const ar=num(a.rank??a._rank),br=num(b.rank??b._rank);
 const at=Boolean(a.tied??a._tied),bt=Boolean(b.tied??b._tied);
 return ar-br||Number(at)-Number(bt);
}
function sameRecordValue(a,b){const an=Number(a),bn=Number(b);return Number.isFinite(an)&&Number.isFinite(bn)?Math.abs(an-bn)<1e-9:String(a)===String(b)}
function tiedRowsForTop(rows,valueKey='value'){const valid=[...rows].filter(x=>num(x[valueKey])!==0).sort((a,b)=>num(a.rank)-num(b.rank)||num(b[valueKey])-num(a[valueKey]));if(!valid.length)return[];const top=valid[0];return valid.filter(x=>sameRecordValue(x[valueKey],top[valueKey]))}
function joinedOwners(rows,nameKey='record_holder',idKey='franchise_id'){const seen=new Set();return rows.filter(x=>{const k=String(x[idKey]);if(seen.has(k))return false;seen.add(k);return true}).map(x=>ownerName(x[nameKey],x[idKey])).join(' / ')}

/* Each official record is one illustrated leaderboard, with one portrait per
   distinct franchise even if it has tied the record in multiple games/seasons. */
function uniqueRecordManagers(rows){
 const seen=new Set();
 return rows.filter(x=>{
  const id=Number(x.id);
  const key=Number.isInteger(id)&&id>0?'franchise:'+id:'owner:'+String(x.name||'').trim().toLowerCase();
  if(seen.has(key))return false;
  seen.add(key);return true;
 });
}
function recordPodiumCard({title,href,leaders,badge='RECORD',tone='mint',note='',allowRepeat=false,summarizeTiedRivals=false}) {
 // Individual performances may belong to the same manager more than once.
 // For aggregate records/streaks rank each franchise once.
 const ranked=allowRepeat?[...(leaders||[])]:uniqueRecordManagers(leaders||[]);
 if(!ranked.length)return '';
 const top=ranked[0];
 const tiedEntries=ranked.filter(x=>sameRecordValue(x.value,top.value));
 const tiedManagers=uniqueRecordManagers(tiedEntries);
 // Preview the top three *ranked places*, including every entry tied
 // at the cutoff. E.g. two tied winners occupy ranks T1/T1, so every
 // performance tied for third must appear as T3, not just the first one.
 // The top portrait mosaic already includes every tied winning manager.
 const rivalCandidates=ranked.filter(x=>!sameRecordValue(x.value,top.value));
 const rivalSlots=Math.max(0,3-tiedEntries.length);
 const boundary=rivalSlots>0 ? rivalCandidates[Math.min(rivalSlots,rivalCandidates.length)-1] : undefined;
 const rivals=boundary
  ? rivalCandidates.filter((x,i)=>i<rivalSlots||sameRecordValue(x.value,boundary.value))
  : [];
 const columns=Math.min(tiedManagers.length,5);
 const pics=`<div class="fig-podium-photo fig-tie-photos" data-tied="${tiedManagers.length}" style="--fig-portrait-cols:${columns}" aria-label="${tiedManagers.length} record holder${tiedManagers.length===1?'':'s'}">${tiedManagers.map(x=>ownerAvatar(x.id,'fig-podium-avatar')).join('')}</div>`;
 const names=tiedManagers.map(x=>esc(displayOwnerName(x.name,x.id))).join(' · ');
 const displayPlacement=(entry)=>{
  const first=ranked.findIndex(x=>sameRecordValue(x.value,entry.value));
  const isTied=ranked.some((x,i)=>i!==first&&sameRecordValue(x.value,entry.value));
  return `${isTied?'T':''}${first+1}`;
 };
 // Keep at most two preview rows. When a tied placement overflows
 // the available space, summarize its entire group rather than arbitrarily
 // naming one person and calling the remaining entries "others".
 // All managers/performances remain visible in the full leaderboard.
 const compactRivals=summarizeTiedRivals&&rivals.length>1&&sameRecordValue(rivals[0].value,rivals[1].value)
  ? [{...rivals[0],otherCount:rivals.length}]
  : rivals.length<=2?rivals
   : sameRecordValue(rivals[0].value,rivals[1].value)
    ? [{...rivals[0],otherCount:rivals.length}]
    : [rivals[0],{...rivals[1],otherCount:rivals.length-1}];
 const opponents=compactRivals.map(r=>`<div class="fig-podium-rival"><span class="fig-podium-rank">${displayPlacement(r)}</span><span class="fig-podium-rival-name">${r.otherCount?`${r.otherCount} others`:esc(displayOwnerName(r.name,r.id))}${!r.otherCount&&r.note?`<small>${esc(r.note)}</small>`:''}</span><b class="fig-podium-rival-score">${esc(r.display??r.value)}</b></div>`).join('');
 const valueText=String(top.display??top.value);
 const valueSize=valueText.length>=12?'fig-record-value-xl':valueText.length>=9?'fig-record-value-long':'';
 const detailNote=note||(allowRepeat&&tiedEntries.length===1?top.note||'':'');
 return `<a class="fig-podium-card fig-record-card fig-podium-${esc(tone)}" href="${esc(href)}">
  <div class="fig-podium-banner">${esc(title)}</div>
  ${pics}
  <div class="fig-podium-name">${names}</div>
  <div class="fig-podium-value ${valueSize}">${esc(valueText)}</div>
  <div class="fig-podium-label">${tiedEntries.length>1?'TIED · ':''}${esc(badge)}</div>
  ${detailNote?`<div class="fig-podium-note">${esc(detailNote)}</div>`:''}
  ${opponents?`<div class="fig-podium-rivals">${opponents}</div>`:''}
  <div class="fig-podium-view">VIEW FULL LEADERBOARD →</div>
 </a>`;
}
// Universal sortable table. Every header is clickable.
let tableCounter=0;
function sortableTable(headers,rows,opts={}){
  const id=`st_${++tableCounter}`;
  const heads=headers.map(h=>typeof h==='string'?{label:h,key:h}:h);
  // All record-history leaderboards use the same pinned rank/name layout,
  // even when COUNT is their only stat (e.g. Weekly High Scores and Top-3 Weeks).
  // Leave unrelated three-column tables on their existing responsive layout.
  const route=(location.hash.startsWith('#/')?location.hash.slice(2):'home').split('/')[0];
  const history=['record','streak','singleseasons','special','playerweeks','playerbombrank','playerbomb'].includes(route);
  const freeze=heads.length>=(history?3:4)&&['#','RANK'].includes(String(heads[0].label).trim().toUpperCase())&&
    ['TEAM','PLAYER','HOLDER','OWNER','OPPONENT'].includes(String(heads[1].label).trim().toUpperCase());
  const body=rows.map((r,i)=>{const cls=[r._class||'',r._href?'clickable-row':''].filter(Boolean).join(' ');const href=r._href?` data-href="${esc(r._href)}"`:'';return `<tr class="${cls}"${href} data-row='${esc(JSON.stringify(r._sort||{}))}'>${heads.map(h=>`<td>${r[h.key]??''}</td>`).join('')}</tr>`}).join('');
  if(!freeze) setTimeout(()=>{bindSortable(id,heads);const t=document.getElementById(id);if(t){$$('tbody tr[data-href]',t).forEach(tr=>{tr.tabIndex=0;tr.setAttribute('role','link');tr.onclick=e=>{if(e.target.closest('a,button,input,select'))return;location.hash=tr.dataset.href};tr.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&!e.target.closest('a,button,input,select')){e.preventDefault();location.hash=tr.dataset.href}}})}},0);
  const html=`<div class="table-wrap"><table id="${id}" class="sortable"><thead><tr>${heads.map((h,i)=>`<th data-col="${i}" data-key="${esc(h.key)}"><button class="sort-head">${h.label}<span class="sort-icon">↕</span></button></th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`
  return freeze ? frozenTable(heads,rows,id,opts) : html;
}
function frozenTable(heads, rows, id, opts={}) {
  const firstHeads = heads.slice(0, 2);
  const statHeads = heads.slice(2);
  const route = (location.hash.startsWith('#/') ? location.hash.slice(2) : 'home').split('/')[0];
  const history = ['record', 'streak', 'singleseasons', 'special', 'playerweeks', 'playerbombrank', 'playerbomb'].includes(route);
  const activeStreaks = route === 'streaks';
  const allowed = h => {
    if (!history && !activeStreaks) return true;
    const title = String(h.label).trim().toUpperCase();
    return history ? /^(VALUE|LENGTH|POINTS|SCORE|BOMBS|COUNT|TOTAL)$/.test(title) : /^(TYPE|LENGTH)$/.test(title);
  };
  const buildHead = (h, i) => {const selected=opts.sortState?.column===i;return `<th data-col="${i}" data-key="${esc(h.key)}"${selected?` aria-sort="${opts.sortState.descending?'descending':'ascending'}"`:''}><button class="sort-head" type="button" ${allowed(h) ? '' : 'disabled aria-disabled="true"'}>${esc(h.label)}<span class="sort-icon" aria-hidden="true">${allowed(h) ? (selected ? (opts.sortState.descending?'↓':'↑') : '↕') : ''}</span></button></th>`;};
  const renderRows = (start, columns) => rows.map((r, i) => {
    const cls = [r._class || '', r._href ? 'clickable-row' : ''].filter(Boolean).join(' ');
    return `<tr class="${esc(cls)}" data-fig-row="${i}" data-row='${esc(JSON.stringify(r._sort || {}))}'${r._href ? ` data-href="${esc(r._href)}" tabindex="0" role="link"` : ''}>${columns.map(h => `<td data-key="${esc(h.key)}">${r[h.key] ?? ''}</td>`).join('')}</tr>`;
  }).join('');
  setTimeout(() => bindFrozenTable(id, heads, opts), 0);
  return `<div class="fig-table-hint">RANK + NAME STAY VISIBLE <span>SWIPE STATS →</span></div>` +
    `<div class="fig-frozen-grid" data-fig-version="77-frozen" data-page="${esc(route)}">` +
    `<div class="fig-frozen-identity"><table id="${id}_fixed" class="fig-frozen-identity-table" aria-label="Fixed rank and name columns"><thead><tr>${firstHeads.map((h, i) => buildHead(h, i)).join('')}</tr></thead><tbody>${renderRows(0, firstHeads)}</tbody></table></div>` +
    `<div class="table-wrap fig-frozen-stats" data-fig-version="75-frozen" role="region" tabindex="0" aria-label="Scroll sideways for additional statistics"><table id="${id}" class="sortable fig-frozen-stats-table" aria-label="Scrollable statistics"><thead><tr>${statHeads.map((h, i) => buildHead(h, i + 2)).join('')}</tr></thead><tbody>${renderRows(2, statHeads)}</tbody></table></div></div>`;
}
function bindFrozenTable(id, heads, opts={}) {
  const right = document.getElementById(id), left = document.getElementById(id + '_fixed');
  if (!right || !left) return;
  const rightBody = right.tBodies[0], leftBody = left.tBodies[0];
  const allHeaders = [...left.querySelectorAll('th'), ...right.querySelectorAll('th')];
  // Two physically separate tables can lay out wrapped player names and stats
  // at different heights (especially after web fonts render on iOS). Align each
  // paired row by its stable data-fig-row key, not by approximate CSS heights.
  const frozenGrid = left.closest('.fig-frozen-grid');
  let syncFrame = 0;
  const syncRowHeights = () => {
    syncFrame = 0;
    if (!left.isConnected || !right.isConnected) return;
    const leftHeaders = [...left.tHead?.rows || []], rightHeaders = [...right.tHead?.rows || []];
    const leftRows = [...leftBody.rows], rightRows = [...rightBody.rows];
    const rightById = new Map(rightRows.map(row => [row.dataset.figRow, row]));
    const pairs = [...leftHeaders.map((row,i) => [row,rightHeaders[i]]),
      ...leftRows.map(row => [row,rightById.get(row.dataset.figRow)])].filter(pair=>pair[0]&&pair[1]);
    // Remove old sizes before measuring; otherwise a prior viewport/column
    // width could lock the rows to unnecessarily tall or short heights.
    for (const [a,b] of pairs) {
      a.style.removeProperty('height');
      b.style.removeProperty('height');
    }
    const sizes = pairs.map(([a,b]) => Math.ceil(Math.max(
      a.getBoundingClientRect().height, b.getBoundingClientRect().height)));
    pairs.forEach(([a,b],i) => {
      const height = sizes[i] + 'px';
      a.style.height = height;
      b.style.height = height;
    });
  };
  const queueRowSync = () => {
    if (!syncFrame && left.isConnected && right.isConnected)
      syncFrame = requestAnimationFrame(syncRowHeights);
  };
  // Initial layout, fonts, responsive viewport changes and late image loads
  // can all alter name-column row heights after the table is first painted.
  queueRowSync();
  document.fonts?.ready?.then(queueRowSync);
  frozenGrid?.addEventListener('load',queueRowSync,true);
  if (frozenGrid && typeof ResizeObserver !== 'undefined') {
    let gridWidth = frozenGrid.getBoundingClientRect().width;
    const observer = new ResizeObserver(entries => {
      if (!left.isConnected) {observer.disconnect();return;}
      const width = entries[0]?.contentRect.width ?? gridWidth;
      if (Math.abs(width-gridWidth)>0.5) {gridWidth=width;queueRowSync();}
    });
    observer.observe(frozenGrid);
  }
  let activeColumn = opts.sortState?.column ?? -1, descending = opts.sortState?.descending ?? true;
  const sortValue = (tr, col) => {
    const key = heads[col].key;
    let parsed;
    try { parsed = JSON.parse(tr.dataset.row || '{}'); } catch { parsed = {}; }
    return parsed[key] === undefined ? (tr.cells[col < 2 ? col : col - 2]?.textContent || '').trim() : parsed[key];
  };
  for (const th of allHeaders) {
    const button = th.querySelector('button');
    if (!button || button.disabled) continue;
    button.addEventListener('click', () => {
      const col = Number(th.dataset.col);
      descending = activeColumn !== col || !descending;
      activeColumn = col;
      if(opts.sortState) { opts.sortState.column=col; opts.sortState.descending=descending; }
      if(typeof opts.onSort === 'function') { opts.onSort(heads[col]?.key, descending); return; }
      const field = heads[col]?.key || '';
      const textual = /^(team|player|owner|holder|type|pos|status)$/i.test(field);
      const ordered = [...rightBody.rows].sort((a, b) => {
        const av = sortValue(a, col), bv = sortValue(b, col);
        const an = textual ? NaN : Number(String(av).replace(/[,%$+]/g, ''));
        const bn = textual ? NaN : Number(String(bv).replace(/[,%$+]/g, ''));
        const cmp = Number.isFinite(an) && Number.isFinite(bn) ? an - bn :
          String(av).localeCompare(String(bv), undefined, {numeric: true, sensitivity: 'base'});
        return descending ? -cmp : cmp;
      });
      const leftById = new Map([...leftBody.rows].map(row => [row.dataset.figRow, row]));
      for (const row of ordered) {
        rightBody.appendChild(row);
        const companion = leftById.get(row.dataset.figRow);
        if (companion) leftBody.appendChild(companion);
      }
      queueRowSync();
      for (const h of allHeaders) {
        const selected = h === th;
        h.removeAttribute('aria-sort');
        const marker = h.querySelector('.sort-icon');
        if (marker && !h.querySelector('button').disabled) marker.textContent = selected ? descending ? '↓' : '↑' : '↕';
        if (selected) h.setAttribute('aria-sort', descending ? 'descending' : 'ascending');
      }
    });
  }
  const openRow = e => {
    if (e.target.closest('a,button,input,select')) return;
    const row = e.target.closest('tr[data-href]');
    if (row && row.dataset.href) location.hash = row.dataset.href;
  };
  leftBody.addEventListener('click', openRow);
  rightBody.addEventListener('click', openRow);
  const keyboardOpen=e=>{
    if((e.key!=='Enter'&&e.key!==' ')||e.target.closest('a,button,input,select'))return;
    const row=e.target.closest('tr[data-href]');
    if(!row||!row.dataset.href)return;
    e.preventDefault();location.hash=row.dataset.href;
  };
  leftBody.addEventListener('keydown',keyboardOpen);
  rightBody.addEventListener('keydown',keyboardOpen);
}

/* Render at most 100 historical performances at first, with opt-in
   increments of 100. Changing points sort applies to ALL archived performances,
   not only the first visible page. Frozen identity/stat panes stay synchronized. */
function pagedWeekHistory(headers, sortedRows, makeRow, opts={}) {
 const pageSize=100, id=`fig_history_${++tableCounter}`;
 const firstDescending=opts.initialDescending!==false;
 let descending=firstDescending, shown=Math.min(pageSize,sortedRows.length);
 const sortState={column:headers.findIndex(h=>h.key===(opts.sortKey||'points')),descending:firstDescending};
 let ordered=sortedRows;
 const label=opts.label||'performances';
 const tableMarkup=()=>{
  const rows=ordered.slice(0,shown).map((record,i)=>makeRow(record,descending===firstDescending?i:sortedRows.length-1-i));
  const t=sortableTable(headers,rows,{sortState,onSort:(key,d)=>{
    if(key!=='points'&&key!=='score')return;
    descending=d;
    ordered=descending===firstDescending?sortedRows:[...sortedRows].reverse();
    shown=Math.min(pageSize,ordered.length);
    update();
  }});
  const remaining=ordered.length-shown;
  return t+`<div class="fig-history-paging">
   <p class="fig-history-count" role="status" aria-live="polite">Showing ${shown.toLocaleString()} of ${ordered.length.toLocaleString()} ${esc(label)}</p>
   ${remaining>0?`<button type="button" class="fig-history-more" data-fig-more>SHOW 100 MORE <span aria-hidden="true">↓</span></button><span class="fig-history-remaining">${remaining.toLocaleString()} remaining</span>`:'<span class="fig-history-complete">All entries shown</span>'}
  </div>`;
 };
 const update=()=>{
  const root=document.getElementById(id);
  if(!root)return;
  const previousScroll=root.querySelector('.fig-frozen-stats')?.scrollLeft??0;
  root.innerHTML=tableMarkup();
  const rightPane=root.querySelector('.fig-frozen-stats');
  if(rightPane)rightPane.scrollLeft=previousScroll;
  root.querySelector('[data-fig-more]')?.addEventListener('click',()=>{
    shown=Math.min(shown+pageSize,ordered.length);
    update();
  });
 };
 setTimeout(()=>{
  const root=document.getElementById(id);
  root?.querySelector('[data-fig-more]')?.addEventListener('click',()=>{
    shown=Math.min(shown+pageSize,ordered.length);
    update();
  });
 },0);
 return `<div class="fig-history-list" id="${id}">${tableMarkup()}</div>`;
}

function bindSortable(id,heads){const t=document.getElementById(id);if(!t)return;
 const route=(location.hash.startsWith('#/')?location.hash.slice(2):'home').split('/')[0];
 const historical=['record','streak','singleseasons','special','playerweeks','playerbombrank','playerbomb'].includes(route);
 const activeStreaks=route==='streaks';
 $$('th',t).forEach(th=>{
   if(t.classList.contains('fig-sticky-table')&&(historical||activeStreaks)){
     const label=th.textContent.replace(/[↕↑↓]/g,'').trim().toUpperCase();
     const allowed=historical ? /^(VALUE|LENGTH|POINTS|SCORE|BOMBS|COUNT|TOTAL)$/.test(label) : /^(TYPE|LENGTH)$/.test(label);
     if(!allowed){const button=th.querySelector('button');if(button){button.disabled=true;button.setAttribute('aria-disabled','true');}return;}
   }
   th.onclick=()=>{const idx=+th.dataset.col,key=th.dataset.key,asc=th.dataset.asc!=='true';$$('th',t).forEach(x=>{x.dataset.asc='';$('.sort-icon',x).textContent='↕'});th.dataset.asc=String(asc);$('.sort-icon',th).textContent=asc?'↑':'↓';const trs=$$('tbody tr',t);trs.sort((a,b)=>{let av,bv;try{av=JSON.parse(a.dataset.row||'{}')[key];bv=JSON.parse(b.dataset.row||'{}')[key]}catch{}if(av===undefined)av=a.children[idx].textContent.trim();if(bv===undefined)bv=b.children[idx].textContent.trim();const an=Number(String(av).replace(/[%,$+]/g,'')),bn=Number(String(bv).replace(/[%,$+]/g,''));let c=(!Number.isNaN(an)&&!Number.isNaN(bn))?an-bn:String(av).localeCompare(String(bv),undefined,{numeric:true,sensitivity:'base'});return asc?c:-c});const tb=$('tbody',t);trs.forEach(r=>tb.appendChild(r))}})}
function pills(id,items,active){return `<div class="pill-row" id="${id}">${items.map(x=>`<button class="pill ${String(x.value)===String(active)?'active':''}" data-value="${esc(x.value)}">${esc(x.label)}</button>`).join('')}</div>`}
function bindPills(id,cb){$$(`#${id} .pill`).forEach(b=>b.onclick=()=>{$$(`#${id} .pill`).forEach(x=>x.classList.remove('active'));b.classList.add('active');cb(b.dataset.value)})}
// FLEX is an aggregate position view: RB + WR + TE, never QB.
function playerBookMatchesPosition(playerPosition, selected){const p=String(playerPosition||'').toUpperCase();return selected==='ALL'||(selected==='FLEX'?['RB','WR','TE'].includes(p):p===selected)}


function standingsTableFor(season,view){
 let data,heads,rows;
 if(season==='career'&&view==='actual'){
  data=[...DATA.standingsCareer].sort((a,b)=>b.win_pct-a.win_pct||b.points_for-a.points_for);
  heads=[['rank','#'],['team','TEAM'],['w','W'],['l','L'],['win','WIN %'],['pf','PF'],['diff','DIFF']];
  rows=data.map((x,i)=>({rank:i+1,team:ownerLink(x.owner_name,x.franchise_id),w:x.wins,l:x.losses,win:pct(x.win_pct),pf:money(x.points_for),diff:`${num(x.point_differential)>=0?'+':''}${money(x.point_differential)}`,_sort:{rank:i+1,team:displayOwnerName(x.owner_name,x.franchise_id),w:x.wins,l:x.losses,win:x.win_pct,pf:x.points_for,diff:x.point_differential}}));
 }
 else if(season==='career'&&view==='allplay'){
  data=[...DATA.allPlayCareer].sort((a,b)=>b.all_play_win_pct-a.all_play_win_pct);
  heads=[['rank','#'],['team','TEAM'],['w','AP W'],['l','AP L'],['win','AP %'],['pf','PF']];
  rows=data.map((x,i)=>({rank:i+1,team:ownerLink(x.owner_name,x.franchise_id),w:x.all_play_wins,l:x.all_play_losses,win:pct(x.all_play_win_pct),pf:money(x.points_for),_sort:{rank:i+1,team:displayOwnerName(x.owner_name,x.franchise_id),w:x.all_play_wins,l:x.all_play_losses,win:x.all_play_win_pct,pf:x.points_for}}));
 }
 else if(season==='career'&&view==='luck'){
  const g={};DATA.luckSeasons.forEach(x=>{const z=g[x.franchise_id]??={franchise_id:x.franchise_id,owner_name:x.owner_name,wins:0,expected:0,luck:0,apw:0,apl:0};z.wins+=num(x.wins);z.expected+=num(x.expected_wins_all_play);z.luck+=num(x.luck_wins);z.apw+=num(x.all_play_wins);z.apl+=num(x.all_play_losses)});
  data=Object.values(g).sort((a,b)=>b.luck-a.luck);heads=[['rank','#'],['team','TEAM'],['w','W'],['exp','EXPECTED W'],['luck','LUCK W'],['ap','ALL-PLAY %']];
  rows=data.map((x,i)=>{const ap=x.apw/(x.apw+x.apl)*100;return{rank:i+1,team:ownerLink(x.owner_name,x.franchise_id),w:x.wins,exp:x.expected.toFixed(2),luck:`${x.luck>=0?'+':''}${x.luck.toFixed(2)}`,ap:pct(ap),_sort:{rank:i+1,team:displayOwnerName(x.owner_name,x.franchise_id),w:x.wins,exp:x.expected,luck:x.luck,ap}}});
 }
 else {
  const master=DATA.teamSeasonMaster.filter(x=>String(x.season)===String(season));
  const base=DATA.luckSeasons.filter(x=>String(x.season)===String(season));
  if(view==='luck'){
   data=[...base].sort((a,b)=>b.luck_wins-a.luck_wins);heads=[['rank','#'],['team','TEAM'],['w','W'],['exp','EXPECTED W'],['luck','LUCK W'],['ap','ALL-PLAY %'],['delta','ACTUAL - AP %']];
   rows=data.map((x,i)=>({rank:i+1,team:ownerLink(x.owner_name,x.franchise_id),w:x.wins,exp:Number(x.expected_wins_all_play).toFixed(2),luck:`${num(x.luck_wins)>=0?'+':''}${Number(x.luck_wins).toFixed(2)}`,ap:pct(x.all_play_win_pct),delta:`${num(x.actual_minus_all_play_pct)>=0?'+':''}${Number(x.actual_minus_all_play_pct).toFixed(2)}%`,_sort:{rank:i+1,team:displayOwnerName(x.owner_name,x.franchise_id),w:x.wins,exp:x.expected_wins_all_play,luck:x.luck_wins,ap:x.all_play_win_pct,delta:x.actual_minus_all_play_pct}}));
  } else if(view==='allplay'){
   data=[...master].sort((a,b)=>b.all_play_win_pct-a.all_play_win_pct);heads=[['rank','#'],['team','TEAM'],['w','AP W'],['l','AP L'],['win','AP %'],['pf','PF'],['maxpf','MAX PF']];
   rows=data.map((x,i)=>({rank:i+1,team:ownerLink(x.owner_name,x.franchise_id),w:x.all_play_wins,l:x.all_play_losses,win:pct(x.all_play_win_pct),pf:money(x.points_for),maxpf:money(x.max_pf),_sort:{rank:i+1,team:displayOwnerName(x.owner_name,x.franchise_id),w:x.all_play_wins,l:x.all_play_losses,win:x.all_play_win_pct,pf:x.points_for,maxpf:x.max_pf}}));
  } else {
   data=[...master].sort((a,b)=>num(a.regular_season_finish)-num(b.regular_season_finish));heads=[['rank','#'],['team','TEAM'],['w','W'],['l','L'],['win','WIN %'],['pf','PF'],['maxpf','MAX PF'],['diff','DIFF']];
   rows=data.map((x,i)=>({rank:i+1,team:ownerLink(x.owner_name,x.franchise_id),w:x.wins,l:x.losses,win:pct(x.win_pct),pf:money(x.points_for),maxpf:money(x.max_pf),diff:`${num(x.point_differential)>=0?'+':''}${money(x.point_differential)}`,_sort:{rank:i+1,team:displayOwnerName(x.owner_name,x.franchise_id),w:x.wins,l:x.losses,win:x.win_pct,pf:x.points_for,maxpf:x.max_pf,diff:x.point_differential}}));
  }
 }
 return sortableTable(heads.map(([key,label])=>({key,label})),rows);
}

// Every first-level league section lives here, shared by Home and More.
const LEAGUE_MENU_ITEMS=[
 {icon:'◎',label:'TEAMS',href:'#/teams'},
 {icon:'★',label:'TEAM RECORDS',href:'#/records'},
 {icon:'◌',label:'PLAYER RECORDS',href:'#/players'},
 {icon:'⚡',label:'STREAKS',href:'#/streaks'},
 {icon:'▤',label:'DRAFT RANKINGS',href:'#/draft'},
 {icon:'◈',label:'MANAGER RATINGS',href:'#/manager-ratings'},
 {icon:'⇄',label:'TRADE RATINGS',href:'#/trades'},
 {icon:'▥',label:'DYNASTY VALUES',href:'#/dynasty'},
 {icon:'◉',label:'DYNASTY DOMINANCE',href:'#/dynasty-dominance'},
 {icon:'↗',label:'DYNASTY STOCK MARKET',href:'#/stock-market'},
 {icon:'↔',label:'HEAD-TO-HEAD',href:'#/h2h'},
 {icon:'♛',label:'CHAMPIONS',href:'#/champions'},
 {icon:'◉',label:'PLAYOFF CALCULATOR',href:'#/playoff-calculator'},
 {icon:'▥',label:'HISTORICAL PREDICTIONS',href:'#/historical-predictions'},
 {icon:'▦',label:'GAME ARCHIVE',href:'#/games'}
];
function appLauncher(){
 const items=LEAGUE_MENU_ITEMS;
 return `<section class="app-menu-section"><div class="app-menu-title-wrap"><h2 class="app-menu-title">MENU</h2></div><div class="app-menu-shell"><div class="app-menu-grid">${items.map(i=>`<a class="app-tile" href="${i.href}"><div class="app-tile-icon">${i.icon}</div><div class="app-tile-label">${i.label}</div></a>`).join('')}</div></div></section>`
}



// RosterAudit market values; never mistake current valuations for trade-date prices.
const raReady=()=>DATA.raValues?.status==='ready'&&Object.keys(DATA.raValues?.players||{}).length>0;
const raCredit=()=>`<a href="https://rosteraudit.com" target="_blank" rel="noopener noreferrer">Values by RosterAudit.com ↗</a>`;
const raFormat=()=>{const cfg=DATA.raValues?.format||{};const f=cfg.format==='1qb'?'1QB':'Superflex';const p=Number(cfg.receptions)===.5?'Half PPR':'Full PPR';const tep=Number(cfg.te_reception_bonus)>0?' · TE Premium':'';const target=`${cfg.teams||10}-team ${f} · ${p}${tep}`;return DATA.raValues?.snapshot_source?.kind==='csv'&&!DATA.raValues.snapshot_source.preset_verified?`CSV export (scoring preset not specified) · League target: ${target}`:target};
const raDate=()=>{const d=DATA.raValues?.updated_at;if(!d)return 'Awaiting first update';if(/^\d{4}-\d{2}-\d{2}$/.test(d)){const [y,m,day]=d.split('-');return `${m}/${day}/${y}`}return new Date(d).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'})};
function raPlayer(id){
 // No value for a known player ID means 0, not unvalued. A missing entire
 // RosterAudit snapshot remains null so we never mistake a sync failure for 0.
 if(!raReady()||id===null||id===undefined||id==='')return null;
 const p=DATA.raValues.players[String(id)];
 const value=p&&p.value!==null&&p.value!==undefined&&p.value!==''?Number(p.value):NaN;
 return Number.isFinite(value)?Math.max(0,value):0;
}
// The original franchise (not the current pick holder) determines the league's
// custom pick tiers. These are modern RosterAudit *comparables*, never prices
// reconstructed from the date of an old trade.
const JAMES_PICK_ORIGIN=10, HAYDEN_PICK_ORIGIN=6, BOEK_PICK_ORIGIN=1;
function raPickTier(year,round,tier){
 if(!raReady())return null;
 const raw=DATA.raValues.future_picks?.[`${Number(year)}:${Number(round)}:${tier}`];
 return raw!==undefined&&raw!==null&&Number.isFinite(Number(raw))?Number(raw):null;
}
function raPickValuation(year,round,originalFranchiseId){
 const y=Number(year),r=Number(round),origin=Number(originalFranchiseId);
 const isJames=origin===JAMES_PICK_ORIGIN;
 const isLateOrigin=origin===HAYDEN_PICK_ORIGIN||origin===BOEK_PICK_ORIGIN;
 const tier=isJames?'early':isLateOrigin?'late':'mid';
 // James is *always* a 2027 early comparable, regardless of year.
 // For past drafts the supplied market snapshot has no historical 2024–26
 // values; use a clearly identified 2027 equivalent rather than silently
 // imputing an unavailable historical price.
 const sourceYear=isJames||y<2027?2027:y;
 const value=raPickTier(sourceYear,r,tier);
 const originalName=isJames?'James':origin===HAYDEN_PICK_ORIGIN?'Hayden':origin===BOEK_PICK_ORIGIN?'Boek':null;
 const sourceDescription=sourceYear!==y?`2027 ${tier} round ${r} comparable`:`${y} ${tier} round ${r}`;
 return {
  value,tier,isJames,isLateOrigin,sourceYear,isProxy:sourceYear!==y,
  label:`${originalName?`${originalName}-origin pick · `:''}${sourceDescription}`
 };
}
// FIG dynasty-only valuation for James-origin FUTURE picks. Historical trades
// retain their existing market-comparable logic.
const FIG_JAMES_DYNASTY_FUTURE_ROUNDS=[6300,1600,464,146];
function raDynastyPickValuation(year,round,originalFranchiseId){
 const r=Number(round),origin=Number(originalFranchiseId);
 if(origin===JAMES_PICK_ORIGIN&&Number.isInteger(r)&&r>=1&&r<=4){
  return {value:FIG_JAMES_DYNASTY_FUTURE_ROUNDS[r-1],tier:'league',isJames:true,
   isLateOrigin:false,sourceYear:null,isProxy:false,
   label:'James original · Round '+r+' · FIG fixed dynasty value'};
 }
 return raPickValuation(year,round,originalFranchiseId);
}
const raValueText=n=>n===null||n===undefined?'Not valued':money(n);
function raTeamData(id){
 const roster=[...new Map((DATA.currentRoster||[]).filter(x=>+x.franchise_id===+id).map(x=>[String(x.player_id),x])).values()];
 const draftYear=Math.max(2026,...(DATA.draftPicks||[]).filter(x=>x.draft_status==='complete'&&x.draft_type==='rookie').map(x=>+x.draft_season));
 const picks=(DATA.currentPicks||[]).filter(x=>+x.current_franchise_id===+id&&+x.pick_season>draftYear);
 const known=roster.map(x=>raPlayer(x.player_id)).filter(x=>x!==null);
 const knownPickValues=picks.map(x=>raDynastyPickValuation(x.pick_season,x.round,x.original_franchise_id).value).filter(x=>x!==null);
 const playerValue=known.reduce((s,x)=>s+x,0),pickValue=knownPickValues.reduce((s,x)=>s+x,0);
 return {roster,picks,playersMatched:known.length,picksMatched:knownPickValues.length,playerValue,pickValue,knownTotal:playerValue+pickValue,allValued:known.length===roster.length&&knownPickValues.length===picks.length};
}
function raTeamPanel(id){
 if(!raReady())return `<section class="ra-team-overview ra-loading"><div class="ra-eyebrow">DYNASTY MARKET VALUE</div><h2>Awaiting RosterAudit sync</h2><p>Run the daily data workflow once after deploying v46. ${raCredit()}</p></section>`;
 const z=raTeamData(id);
 return `<section class="ra-team-overview"><div class="ra-header-row"><div><div class="ra-eyebrow">DYNASTY MARKET VALUE · ${esc(raFormat())}</div><h2>${money(z.knownTotal)} <span>tracked value</span></h2></div><a href="#/dynasty" class="ra-board-link">LEAGUE RANKINGS →</a></div><div class="ra-team-figures"><div><span>PLAYERS</span><strong>${money(z.playerValue)}</strong><small>${z.playersMatched} of ${z.roster.length} matched</small></div><div><span>FUTURE PICKS</span><strong>${z.picksMatched?money(z.pickValue):'–'}</strong><small>${z.picksMatched} of ${z.picks.length} priced</small></div></div><p>Updated ${esc(raDate())} · ${raCredit()}</p></section>`;
}

function renderTradeGapGame(difference){
 // v52: Fantasy roster under a market-value budget; only RosterAudit players
 // worth >= 200. The SFLX challenge slot is QB-only by house rule.
 // Keep the game budget tied to the *same* market gap calculation used by
 // the James/Hayden cumulative trade totals. Never round or freeze it at 28K.
 const GAME_BUDGET=Math.max(0,Number.isFinite(Number(difference))?Number(difference):0);
 const GAME_MIN_VALUE=200;
 if(!raReady())return `<section class="jh-gap-game jh-gap-unavailable"><div class="jh-gap-pitch"><span class="jh-gap-kicker">TRADE GAP LINEUP CHALLENGE</span><h3>Market values are updating</h3><p>The lineup budget will appear when RosterAudit values are available.</p>${raCredit()}</div></section>`;
 if(GAME_BUDGET===0)return `<section class="jh-gap-game jh-gap-unavailable"><div class="jh-gap-pitch"><span class="jh-gap-kicker">TRADE GAP LINEUP CHALLENGE</span><strong>0</strong><h3>No gap to spend</h3><p>James and Hayden currently have equal recorded trade-market totals. The game will return if a gap opens up.</p>${raCredit()}</div></section>`;
 const rosterSetting=(DATA.league||[]).slice().sort((a,b)=>Number(b.season)-Number(a.season))[0];
 let gameSlots=[];
 try{gameSlots=JSON.parse(rosterSetting?.roster_positions_json||'[]').filter(x=>['QB','RB','WR','TE','FLEX','SUPER_FLEX'].includes(x));}catch(e){}
 if(!gameSlots.length)gameSlots=['QB','RB','RB','WR','WR','WR','TE','FLEX','FLEX','SUPER_FLEX'];
 const gamePool=Object.entries(DATA.raValues?.players||{}).filter(([id,p])=>Number(p.value)>=GAME_MIN_VALUE&&['QB','RB','WR','TE'].includes(p.position)).map(([id,p])=>({id,name:p.name,pos:p.position,value:Number(p.value)})).sort((a,b)=>b.value-a.value||a.name.localeCompare(b.name));
 const gameById=new Map(gamePool.map(x=>[x.id,x]));
 const gameEligible=(slot,pos)=>slot==='SUPER_FLEX'?pos==='QB':(slot==='FLEX'?['RB','WR','TE'].includes(pos):slot===pos);
 let gamePicked=gameSlots.map(()=>''),gameSearch='',gameMessage='';
 const gameHtml=()=>`<section class="jh-gap-game" id="jhGapChallenge"><div class="jh-gap-pitch"><span class="jh-gap-kicker">THE JAMES–HAYDEN TRADE GAP</span><strong>${money(difference)}</strong><span class="jh-gap-unit">DYNASTY MARKET POINTS</span><h3>BUILD A STARTING TEN WITH THE TRADE GAP.</h3><div class="jh-gap-rules"><span>10-TEAM SUPERFLEX (SFLX: QB ONLY)</span><span>FULL PPR PRESET TARGET</span><span>NO DUPLICATE PLAYERS</span><span>200+ VALUE ONLY</span><span>BUDGET = EXACT TRADE GAP</span></div></div><div class="jh-lineup-game"><div class="jh-game-head"><div><span>TRADE GAP LINEUP CHALLENGE</span><h4>BUILD YOUR DREAM TEAM</h4></div><span class="jh-game-badge">${gameSlots.length} STARTERS</span></div><div class="jh-game-score"><div><span>SPENT</span><strong id="jhGameSpent">0</strong></div><div><span>REMAINING</span><strong id="jhGameLeft">${money(GAME_BUDGET)}</strong></div></div><div class="jh-game-meter"><span id="jhGameMeter" style="width:0%"></span></div><label class="jh-game-search-label" for="jhGameSearch">FIND A PLAYER <small>(${gamePool.length} eligible at ${money(GAME_MIN_VALUE)}+)</small></label><input id="jhGameSearch" class="jh-game-search" type="search" placeholder="Filter player choices by name..." autocomplete="off"><div id="jhGameSlots" class="jh-game-slots"></div><div id="jhGameStatus" class="jh-game-status" role="status" aria-live="polite"></div><div class="jh-game-actions"><button type="button" data-jh-game="surprise">SURPRISE ME</button><button type="button" data-jh-game="reset">CLEAR TEAM</button></div><p class="jh-game-credit">${raCredit()} · ${esc(raDate())}</p></div></section>`;
 const mountGame=()=>{
  const root=document.querySelector('#jhGapChallenge');if(!root)return;
  const spent=()=>gamePicked.reduce((s,k)=>s+(gameById.get(k)?.value||0),0);
  const render=()=>{
   const chosen=new Set(gamePicked.filter(Boolean));
   document.querySelector('#jhGameSlots').innerHTML=gameSlots.map((slot,i)=>{
    const options=gamePool.filter(p=>gameEligible(slot,p.pos)&&(!gameSearch||p.name.toLowerCase().includes(gameSearch)||p.id===gamePicked[i])).map(p=>`<option value="${esc(p.id)}" ${gamePicked[i]===p.id?'selected':''} ${chosen.has(p.id)&&gamePicked[i]!==p.id?'disabled':''}>${esc(p.name)} · ${esc(p.pos)} · ${money(p.value)}</option>`).join('');
    return `<label class="jh-game-row"><span>${slot==='SUPER_FLEX'?'SFLX (QB ONLY)':esc(slot)} <small>${i+1}</small></span><select data-jh-slot="${i}" aria-label="${esc(slot)} slot ${i+1}"><option value="">CHOOSE PLAYER</option>${options}</select><span class="jh-game-row-price">${gamePicked[i]?money(gameById.get(gamePicked[i])?.value||0):'–'}</span></label>`;
   }).join('');
   const total=spent(),filled=gamePicked.filter(Boolean).length,remaining=GAME_BUDGET-total;
   root.querySelector('#jhGameSpent').textContent=money(total);
   root.querySelector('#jhGameLeft').textContent=money(remaining);
   root.querySelector('#jhGameMeter').style.width=`${Math.min(100,total/GAME_BUDGET*100)}%`;
   root.querySelector('#jhGameStatus').textContent=gameMessage||(filled===gameSlots.length?`LINEUP COMPLETE! ${money(remaining)} unspent.`:`${filled} of ${gameSlots.length} starters chosen · ${money(remaining)} left`);
   root.querySelector('#jhGameStatus').classList.toggle('jh-game-finished',filled===gameSlots.length);
  };
  root.addEventListener('change',e=>{
   const sel=e.target.closest('[data-jh-slot]');if(!sel)return;
   const i=Number(sel.dataset.jhSlot),old=gamePicked[i],id=sel.value;
   if(id&&gamePicked.some((v,k)=>k!==i&&v===id)){gameMessage='That player is already starting.';render();return;}
   if(id&&spent()-(gameById.get(old)?.value||0)+(gameById.get(id)?.value||0)>GAME_BUDGET){gameMessage='Over budget! Pick someone less expensive.';render();return;}
   gamePicked[i]=id;gameMessage='';render();
  });
  root.querySelector('#jhGameSearch').addEventListener('input',e=>{gameSearch=e.target.value.trim().toLowerCase();render()});
  root.addEventListener('click',e=>{
   const btn=e.target.closest('[data-jh-game]');if(!btn)return;
   if(btn.dataset.jhGame==='reset'){gamePicked=gameSlots.map(()=>'');gameMessage='Team cleared. Start your rebuild!';render();return;}
   // Build an affordable sample from cheapest eligibles; add random upgrades,
   // always honoring slots, unique players and the current trade-gap budget.
   const slots=gameSlots.map((pos,i)=>({pos,i,options:gamePool.filter(p=>gameEligible(pos,p.pos)).sort((a,b)=>a.value-b.value)}));
   gamePicked=gameSlots.map(()=>'');
   for(const slot of slots){const p=slot.options.find(x=>!gamePicked.includes(x.id));if(p)gamePicked[slot.i]=p.id;}
   if(gamePicked.some(x=>!x)||spent()>GAME_BUDGET){
    gamePicked=gameSlots.map(()=>'');
    gameMessage='No complete ten-player lineup fits the current trade gap. Try selecting individual players.';
    render();return;
   }
   for(let k=0;k<120;k++){
    const i=Math.floor(Math.random()*gameSlots.length),curr=gameById.get(gamePicked[i]);
    const upgrades=gamePool.filter(p=>gameEligible(gameSlots[i],p.pos)&&!gamePicked.includes(p.id)&&p.value>(curr?.value||0)&&spent()-(curr?.value||0)+p.value<=GAME_BUDGET);
    if(upgrades.length){const pick=upgrades[Math.floor(Math.random()*upgrades.length)];gamePicked[i]=pick.id;}
   }
   gameMessage='Surprise lineup! Swap players to make it yours.';render();
  });
  render();
 };
 setTimeout(mountGame,0);
 return gameHtml();
}

// James & Hayden trade archive. Source-of-truth: Sleeper trade assets and full weekly rosters.
function jamesHaydenTradeArchive(mode='archive'){
 const JAMES_ID=10,HAYDEN_ID=6;
 // Keep incomplete/current/future matchup snapshots out of trade production.
 // For a live season Sleeper's current leg is not a finished week.
 const completedBySeason=new Map((DATA.league||[]).map(s=>[Number(s.season),
   String(s.status).toLowerCase()==='complete'?Number(s.current_leg):Math.max(0,Number(s.current_leg||0)-1)]));
 const isCompleted=w=>Number(w.week)>=1 && Number(w.week)<=Number(completedBySeason.get(Number(w.season))??0);
 const sides=DATA.tradeSides||[], assets=DATA.tradeAssets||[], weeks=DATA.weeklyRosters||[];
 const byTrade=new Map(), receivedByTrade=new Map(), production=new Map();
 sides.forEach(x=>{let k=String(x.transaction_id);if(!byTrade.has(k))byTrade.set(k,new Set());byTrade.get(k).add(+x.franchise_id)});
 assets.filter(a=>a.asset_direction==='Received').forEach(a=>{const k=`${a.transaction_id}:${a.franchise_id}`;if(!receivedByTrade.has(k))receivedByTrade.set(k,[]);receivedByTrade.get(k).push(a)});
 weeks.filter(w=>isCompleted(w)&&w.counts_for_official_records!==false).forEach(w=>{const k=`${w.franchise_id}:${w.player_id}`;if(!production.has(k))production.set(k,[]);production.get(k).push(w)});
 for(const v of production.values())v.sort((a,b)=>+a.season-+b.season||+a.week-+b.week);
 const tradeRows=(DATA.trades||[]).filter(t=>{const ids=byTrade.get(String(t.transaction_id))||new Set();return ids.has(JAMES_ID)&&ids.has(HAYDEN_ID)}).sort((a,b)=>+b.season-+a.season||+b.week-+a.week||String(b.transaction_id).localeCompare(String(a.transaction_id)));
 const years=[...new Set(tradeRows.map(t=>String(t.season)))].sort((a,b)=>+b-+a);
 const person=(id,name)=>`<a class="jh-participant" href="#/team/${id}">${ownerAvatar(id,'jh-portrait')}<span>${name}</span></a>`;
 const received=(t,id)=>receivedByTrade.get(`${t.transaction_id}:${id}`)||[];
 const after=(g,t)=>+g.season>+t.season||(+g.season===+t.season&&+g.week>+t.week);
 const nextExit=(t,id,playerId)=>{let stop=null;for(const tr of (DATA.trades||[])){if(+tr.season<+t.season||(+tr.season===+t.season&&+tr.week<=+t.week))continue;const sent=assets.some(a=>String(a.transaction_id)===String(tr.transaction_id)&&+a.franchise_id===id&&a.asset_direction==='Sent'&&String(a.player_id)===String(playerId)&&a.asset_type==='Player');if(sent&&(!stop||+tr.season<+stop.season||(+tr.season===+stop.season&&+tr.week<+stop.week)))stop=tr}return stop};
 const playerResult=(t,id,a)=>{
  const all=(production.get(`${id}:${a.player_id}`)||[]).filter(g=>after(g,t));
  const exit=nextExit(t,id,a.player_id);
  // The transaction's week is ambiguous; exclude the exit week, not just subsequent weeks.
  const rostered=exit?all.filter(g=>+g.season<+exit.season||(+g.season===+exit.season&&+g.week<+exit.week)):all;
  // A duplicate roster/player/week must never inflate the count.
  const distinct=[...new Map(rostered.map(w=>[`${w.season}:${w.week}:${w.franchise_id}:${w.player_id}`,w])).values()];
  const starts=distinct.filter(w=>w.starter_status==='Starter'), bench=distinct.filter(w=>w.starter_status==='Bench');
  const starterPts=starts.reduce((s,g)=>s+num(g.fantasy_points),0),benchPts=bench.reduce((s,g)=>s+num(g.fantasy_points),0);
  return {starts:starts.length,benches:bench.length,starterPts,benchPts,exit};
 };
 // Track subsequent transfers by the asset's stable original franchise/year/round identity.
 const laterPickTransfers=(t,id,a)=>{
  const key=x=>`${Number(x.pick_season)}:${Number(x.pick_round)}:${Number(x.original_pick_franchise_id)}`;
  return assets.filter(x=>x.asset_type==='Draft Pick'&&x.asset_direction==='Sent'&&+x.franchise_id===+id&&key(x)===key(a)&&
     (+x.season>+t.season||(+x.season===+t.season&&(+x.week>+t.week||(+x.week===+t.week&&String(x.transaction_id)!==String(t.transaction_id))))))
   .sort((x,y)=>+x.season-+y.season||+x.week-+y.week||String(x.transaction_id).localeCompare(String(y.transaction_id)));
 };
  // Audit generated from raw draft, trade, and ownership evidence by the scheduled backend.
  // Reconciled owner+round matches are not an explicit Sleeper original-pick link.
  const pickOutcomeLookup=new Map((DATA.draftAudit||[]).map(row=>[
   `${+row.draft_year}:${+row.round}:${+row.original_franchise}`,row]));
  const pickInfo=(t,id,a)=>{
   const y=+a.pick_season,r=+a.pick_round,orig=+a.original_pick_franchise_id;
   const origin=OWNER_DISPLAY_BY_ID[orig]||`Franchise ${orig||'unknown'}`;
   const completed=(DATA.draftPicks||[]).some(d=>+d.draft_season===y&&d.draft_status==='complete'&&+d.round===r);
   const outcome=pickOutcomeLookup.get(`${y}:${r}:${orig}`);
   const outgoing=laterPickTransfers(t,id,a)[0];
   const wentTo=outgoing&&OWNER_DISPLAY_BY_ID[+outgoing.counterparty_franchise_id];
   const direct=outcome?.resolution_status==='DIRECT_DRAFT_SLOT_MATCH' && outcome?.selection_verified_by_draft_slot===true && outcome?.player_name;
   const inferred=outcome?.resolution_status==='UNIQUE_OWNER_ROUND_MATCH' && outcome?.selection_verified_by_unique_match===true && outcome?.player_name;
   const holder=OWNER_DISPLAY_BY_ID[+(direct?outcome.selecting_franchise:outcome?.expected_draft_owner)]||'an unlisted franchise';
   const pickNumber=outcome?.draft_slot ? `${r}.${String(outcome.draft_slot).padStart(2,'0')}` : `#${outcome?.pick_no}`;
   const matchDescription=direct?`Drafted: ${outcome.player_name} · ${pickNumber} · ${holder}`:inferred?`Drafted: ${outcome.player_name} · #${outcome.pick_no} · ${holder}`:null;
   let draftDescription='Draft pending';
   if(completed){
    const status=outcome?.resolution_status;
    if(matchDescription)draftDescription=matchDescription;
    else if(status==='AMBIGUOUS_MULTIPLE_PICKS_SAME_OWNER_ROUND')draftDescription='Selection unverified';
    else if(status==='UNRESOLVED_ROUND_RECONCILIATION')draftDescription='Selection unverified';
    else if(status==='UNRESOLVED_OWNERSHIP_CHAIN')draftDescription='Selection unverified';
    else draftDescription='Selection unverified';
   }
   const transfer=outgoing?`Traded to ${wentTo||'another franchise'} · ${outgoing.season} Week ${outgoing.week}`:null;
   const chainNote=null; // Ownership discrepancy remains recorded in the audit data.
   return {label:`${y||'Unknown year'} · Round ${r||'?'} · ${origin}'s original pick`,detail:[transfer,draftDescription,chainNote].filter(Boolean).join(' · ')};
  };
 const exitLabel=(z,id,a)=>{
  if(!z.exit)return '';
  const move=assets.find(x=>String(x.transaction_id)===String(z.exit.transaction_id)&&+x.franchise_id===+id&&x.asset_direction==='Sent'&&x.asset_type==='Player'&&String(x.player_id)===String(a.player_id));
  const dest=+move?.counterparty_franchise_id;
  const target=dest===JAMES_ID?'back to James':dest===HAYDEN_ID?'back to Hayden':dest?`to ${OWNER_DISPLAY_BY_ID[dest]||'another franchise'}`:'away';
  return `Later traded ${target} · ${z.exit.season} Week ${z.exit.week}`;
 };
 // One valuation function for BOTH the asset display and side totals. No silent zeroes.
 const tradeAssetMarket=(t,id,a)=>{
  if(a.asset_type==='Draft Pick'||(a.pick_season&&a.pick_round)){
   const v=raPickValuation(a.pick_season,a.pick_round,a.original_pick_franchise_id);
   const outcome=pickOutcomeLookup.get(`${+a.pick_season}:${+a.pick_round}:${+a.original_pick_franchise_id}`);
   const laterTraded=laterPickTransfers(t,id,a).length>0;
   const selectedElsewhere=outcome?.selection_verified_by_draft_slot===true &&
     Number.isFinite(+outcome.selecting_franchise) && Number(outcome.selecting_franchise)!==Number(id);
   // IMPORTANT: The receiving manager got a PICK, not the eventual rookie, if
   // they subsequently traded the pick. Draft outcome is retained as history,
   // but the rookie's present market value must NOT enter this trade-side sum.
   if(laterTraded||selectedElsewhere||v.isJames){
    const reason=laterTraded?'Traded away after acquisition':selectedElsewhere?'Drafted by another franchise':'League-specific James pick rule';
    return {value:v.value,label:`Pick value`,
      extra:`${reason}. ${v.isProxy?'2027 comparable (no historical-year market quote).':'Published year/tier estimate.'} Drafted player shown for history only.`};
   }
   if(outcome?.selection_verified_by_draft_slot===true){
    return {value:raPlayer(outcome.player_id),label:'Drafted player value',
      extra:'Pick was not recorded as subsequently transferred; only count the player when drafted by this recipient. Not a trade-date value.'};
   }
   return {value:v.value,label:`Pick value`,
     extra:`${v.isProxy?'2027 comparable (no historical-year market quote).':'Published year/tier estimate.'} Not a trade-date value.`};
  }
  if(a.asset_type==='Player')return {value:raPlayer(a.player_id),label:'Player value',extra:'Current value, not value at time of trade'};
  // FAAB and other assets have no published dynasty market value and are not assigned zero.
  return {value:null,label:'No RosterAudit market value',extra:'Excluded from matched-asset sum'};
 };
 // Asset journeys use verified, ordered transfers. When an asset is part of
 // a later package, list everything exchanged without claiming one-for-one
 // conversion or adding any successor values to the ORIGINAL trade total.
 const item=(t,id,a)=>{
  const pick=a.asset_type==='Draft Pick'||(a.pick_season&&a.pick_round);
  const market=tradeAssetMarket(t,id,a);
  const valuation=market.value!==null?`<div class="ra-trade-value">${esc(market.label)}: <b>${money(market.value)}</b></div>`:`<div class="ra-trade-unvalued">No published market value · excluded from total</div>`;
  if(pick){const p=pickInfo(t,id,a);return `<li class="jh-item"><div class="jh-item-top"><span class="jh-kind">DRAFT PICK</span><strong>${esc(p.label)}</strong></div><div class="jh-asset-detail">${esc(p.detail)}</div>${valuation}</li>`}
  if(a.asset_type==='FAAB')return `<li class="jh-item"><div class="jh-item-top"><span class="jh-kind">FAAB</span><strong>${esc(a.asset_label||a.faab_amount)}</strong></div>${valuation}</li>`;
  const z=playerResult(t,id,a);
  return `<li class="jh-item"><div class="jh-item-top"><span class="jh-kind">PLAYER</span>${playerHeadshot(a.player_id,a.player_name||a.asset_label||'Unknown player')}<strong>${esc(a.player_name||a.asset_label||'Unknown player')}</strong><span class="jh-position">${esc(a.position||'')}</span></div>${valuation}<div class="jh-production"><span><b>${money(z.starterPts)}</b> lineup pts <small>${z.starts} starts</small></span><span><b>${money(z.benchPts)}</b> bench pts <small>${z.benches} weeks</small></span></div>${z.exit?`<div class="jh-asset-note">${esc(exitLabel(z,id,a))}</div>`:''}</li>`;
 };
 // Count only completed-week production by players received in these trades.
 // These values mirror the individual trade cards; bench scoring is separate
 // and draft-pick recipients do not inherit a drafted player's production.
 const totals=(t,id)=>received(t,id).filter(a=>a.asset_type==='Player').reduce((acc,a)=>{
  const z=playerResult(t,id,a);
  acc.pts+=z.starterPts;
  acc.starts+=z.starts;
  acc.benchPts+=z.benchPts;
  acc.benches+=z.benches;
  return acc;
 },{pts:0,starts:0,benchPts:0,benches:0});
 const overallProduction=(id)=>tradeRows.reduce((acc,t)=>{
  const z=totals(t,id);
  acc.pts+=z.pts;acc.starts+=z.starts;
  acc.benchPts+=z.benchPts;acc.benches+=z.benches;
  return acc;
 },{pts:0,starts:0,benchPts:0,benches:0});
 const marketTotal=(t,id)=>{
  const vals=received(t,id).map(a=>tradeAssetMarket(t,id,a)),priced=vals.filter(x=>x.value!==null);
  return {total:priced.reduce((sum,x)=>sum+x.value,0),priced:priced.length,count:vals.length};
 };
 const overallMarket=(id)=>tradeRows.reduce((agg,t)=>{
  const z=marketTotal(t,id);
  agg.value+=z.total;agg.priced+=z.priced;agg.count+=z.count;
  agg.players+=received(t,id).filter(a=>a.asset_type==='Player').length;
  agg.picks+=received(t,id).filter(a=>a.asset_type==='Draft Pick').length;
  return agg;
 },{value:0,priced:0,count:0,players:0,picks:0});
 if(mode==='gap')return Math.abs(overallMarket(HAYDEN_ID).value-overallMarket(JAMES_ID).value);
 const overview=(id)=>{
  const z=overallMarket(id),field=overallProduction(id);
  return `<div class="jh-overview-team">${ownerAvatar(id,'jh-overview-avatar')}<div class="jh-overview-figures"><div class="jh-overview-label">${id===JAMES_ID?'JAMES':'HAYDEN'} · ALL ${tradeRows.length} TRADES</div><strong>${z.priced?money(z.value):'–'}</strong><span>CUMULATIVE RECEIVED MARKET VALUE</span><small>${z.priced} of ${z.count} assets valued</small><div class="jh-overview-production"><span>ACCUMULATED LINEUP POINTS</span><strong>${money(field.pts)}</strong><small>${field.starts} starts · ${money(field.benchPts)} bench pts (separate)</small></div></div></div>`;
 };
 const column=(t,id)=>{
  const rows=received(t,id),sum=totals(t,id),market=marketTotal(t,id);
  const coverage=`${market.priced} of ${market.count} assets valued`;
  return `<div class="jh-receives"><div class="jh-receives-label">${id===JAMES_ID?'JAMES':'HAYDEN'} RECEIVED <span>${rows.length} ASSETS</span></div><div class="jh-market-total"><div><span class="jh-market-heading">CURRENT MARKET VALUE</span><strong>${market.priced?money(market.total):'–'}</strong><small>${coverage}${market.priced<market.count?' · unvalued assets excluded':''}</small></div></div><div class="jh-column-total"><b>${money(sum.pts)}</b><span>lineup pts · ${sum.starts} starts</span></div><ul class="jh-assets">${rows.length?rows.map(a=>item(t,id,a)).join(''):'<li class="jh-item">No assets recorded</li>'}</ul></div>`;
 };
 // Trade cards remain keyboard-accessible and collapsed by default.
 const card=(t,i)=>{
  const j=marketTotal(t,JAMES_ID),h=marketTotal(t,HAYDEN_ID);
  return `<div class="jh-trade-row"><details class="jh-trade-card" id="jh-trade-${esc(t.transaction_id)}"><summary class="jh-trade-meta"><span class="jh-trade-identity"><strong>TRADE ${String(tradeRows.length-i).padStart(2,'0')}</strong><span>${esc(t.season)} · WEEK ${esc(t.week)}</span></span><span class="jh-trade-preview"><span>James <b>${j.priced?money(j.total):'–'}</b></span><span>Hayden <b>${h.priced?money(h.total):'–'}</b></span></span><span class="jh-trade-action"><span class="jh-trade-action-text">DETAILS</span><span class="jh-toggle-symbol" aria-hidden="true">⌄</span></span></summary><div class="jh-trade-columns">${column(t,JAMES_ID)}${column(t,HAYDEN_ID)}</div></details></div>`;
 };
 const shell=`<div class="jh-archive"><div class="jh-header"><div class="jh-duo">${person(JAMES_ID,'JAMES')}<span class="jh-versus">↔</span>${person(HAYDEN_ID,'HAYDEN')}</div><div class="jh-summary"><strong>${tradeRows.length}</strong><span>DIRECT TRADES</span></div></div><div class="jh-overall"><div class="jh-overall-title">ALL-TIME TRADE VALUE RECEIVED <small>${tradeRows.length} DEALS · CURRENT DYNASTY VALUES</small></div><div class="jh-overall-grid">${overview(JAMES_ID)}${overview(HAYDEN_ID)}</div></div>${renderTradeGapGame(Math.abs(overallMarket(HAYDEN_ID).value-overallMarket(JAMES_ID).value))}<div class="jh-toolbar"><div class="jh-filters" id="jhYears"><button type="button" class="jh-year active" data-year="all">ALL ${tradeRows.length}</button>${years.map(y=>`<button type="button" class="jh-year" data-year="${esc(y)}">${esc(y)}</button>`).join('')}</div><div class="jh-toolbar-right"><span class="jh-count" id="jhShown"></span><button type="button" class="jh-expand-all" id="jhExpandAll">EXPAND ALL</button></div></div><div class="ra-trade-context">${raReady()?`Market values · ${esc(raDate())}`:"Market values pending"} · ${raCredit()}</div><div class="jh-list" id="jhTradeList"></div></div>`;
 setTimeout(()=>{const root=document.querySelector('.jh-archive');if(!root)return;const draw=year=>{const rows=year==='all'?tradeRows:tradeRows.filter(t=>String(t.season)===year);root.querySelector('#jhTradeList').innerHTML=rows.length?rows.map(t=>card(t,tradeRows.indexOf(t))).join(''):'<div class="jh-empty">No trades for this year.</div>';root.querySelector('#jhShown').textContent=`${rows.length} ${rows.length===1?'TRADE':'TRADES'}`};root.querySelectorAll('.jh-year').forEach(b=>b.addEventListener('click',()=>{root.querySelectorAll('.jh-year').forEach(x=>x.classList.toggle('active',x===b));draw(b.dataset.year)}));root.addEventListener('click',e=>{const source=e.target.closest('[data-jh-target]');if(!source)return;const id=source.dataset.jhTarget;if(!tradeRows.some(t=>String(t.transaction_id)===id))return;const all=root.querySelector('.jh-year[data-year="all"]');if(all){root.querySelectorAll('.jh-year').forEach(x=>x.classList.toggle('active',x===all));draw('all')}const target=document.getElementById(`jh-trade-${id}`);if(target){target.open=true;target.scrollIntoView({behavior:'smooth',block:'start'})}});const allBtn=root.querySelector('#jhExpandAll');const updateAllBtn=()=>{const cards=[...root.querySelectorAll('.jh-trade-card')];allBtn.textContent=cards.length&&cards.every(c=>c.open)?'COLLAPSE ALL':'EXPAND ALL'};allBtn.addEventListener('click',()=>{const cards=[...root.querySelectorAll('.jh-trade-card')];const opening=!cards.every(c=>c.open);cards.forEach(c=>{c.open=opening});updateAllBtn()});root.addEventListener('toggle',e=>{if(e.target.matches?.('.jh-trade-card'))updateAllBtn()},true);root.querySelectorAll('.jh-year').forEach(b=>b.addEventListener('click',updateAllBtn));draw('all')},0);
 return section('JAMES & HAYDEN TRADE HISTORY',shell);
}

async function home(){
 await load(['league','standingsCareer','allPlayCareer','luckSeasons','teamSeasonMaster','playerLog','trades','tradeSides','tradeAssets','tradeLineage','draftPicks','draftAudit','transactions','weeklyRosters','raValues']);navActive('home');
 const latest=Math.max(...DATA.league.map(x=>+x.season));
 const currentSeasonInfo=DATA.league.find(x=>+x.season===latest)||{};
 const years=[...new Set(DATA.teamSeasonMaster.map(x=>+x.season))].sort((a,b)=>b-a);
 const jack=DATA.standingsCareer.find(x=>+x.franchise_id===JACK_ID);
 const puka20=DATA.playerLog.filter(x=>x.player_name==='Puka Nacua'&&num(x.starter_points)>=20).length;
 let season=String(latest),view='actual';
 app.innerHTML=hero('OFFICIAL LEAGUE ARCHIVE','FROMM IS<br>GARBAGE','Four seasons of dynasty history, receipts, bad trades and arguments.')+
 `<section class="section fig-live-panel" aria-label="Current-week Sleeper matchups"><div class="section-head"><h2 class="section-title">CURRENT WEEK MATCHUPS</h2><div class="section-note">Unofficial until Sleeper finalizes the week</div></div><div class="fig-live-summary"><span class="fig-live-badge">SLEEPER SCORES</span><span id="figLiveStatus" role="status" aria-live="polite">Connecting…</span></div><div id="figLiveBoard" data-league-id="${esc(currentSeasonInfo.league_id||'')}"><div class="fig-live-empty">Getting current matchups from Sleeper…</div></div></section>`+
 `<a href="#/playoff-calculator" class="pcl-home-link"><span><strong>PLAYOFF CALCULATOR</strong><small>Playoff odds · five-team bracket · test every remaining matchup</small></span><span aria-hidden="true">OPEN →</span></a>`+
 `<section class="section home-standings"><div class="section-head"><h2 class="section-title">STANDINGS</h2></div><div class="control-label">SEASON</div>${pills('homeSeasonPills',[{value:'career',label:'ALL-TIME'},...years.map(y=>({value:y,label:y}))],season)}<div class="control-label spaced">VIEW</div>${pills('homeStandView',[{value:'actual',label:'ACTUAL'},{value:'allplay',label:'ALL-PLAY'},{value:'luck',label:'LUCK'}],view)}<div id="homeStandingsTable" class="control-output"></div></section>`+
 appLauncher()+
 jamesHaydenTradeArchive();
 const render=()=>{$('#homeStandingsTable').innerHTML=standingsTableFor(season,view)};
 bindPills('homeSeasonPills',v=>{season=v;render()});bindPills('homeStandView',v=>{view=v;render()});render();
 window.dispatchEvent(new Event('fig:home-rendered'));
}

/* Match published playoff bracket rosters to scored games; IDs of bracket games differ from weekly matchup IDs. */
function playoffSeasonResults(season) {
 const year=String(season);
 const bracket=(DATA.playoffs||[]).filter(x=>String(x.season)===year);
 const scored=(DATA.games||[]).filter(g=>String(g.season)===year&&String(g.game_type).toLowerCase().includes('playoff'));
 const rounds=bracket.map(b=>{
  const ids=[+b.roster_a,+b.roster_b].sort((x,y)=>x-y);
  const game=scored.find(g=>+g.week===+b.week&&[+g.franchise_1,+g.franchise_2].sort((x,y)=>x-y).every((id,i)=>id===ids[i]));
  return {...b,game:game||null};
 }).sort((x,y)=>num(x.playoff_round)-num(y.playoff_round)||num(x.week)-num(y.week)||num(x.bracket_matchup_id)-num(y.bracket_matchup_id));
 const title=rounds.find(x=>x.playoff_category==='Championship');
 const bronze=rounds.find(x=>x.playoff_category==='Third Place');
 const winner=title?.game?.winner_franchise_id;
 const finalist=title?.game?(+title.game.franchise_1===+winner?+title.game.franchise_2:+title.game.franchise_1):null;
 return {rounds,champion:winner?+winner:null,runnerUp:finalist,third:bronze?.game?.winner_franchise_id?+bronze.game.winner_franchise_id:null,title,bronze};
}

function playoffSeasonOwner(id,season) {
 if(!id)return '';
 const standings=(DATA.standingsSeasons||[]).find(x=>String(x.season)===String(season)&&+x.franchise_id===+id);
 const career=(DATA.standingsCareer||[]).find(x=>+x.franchise_id===+id);
 return displayOwnerName(standings?.owner_name||career?.owner_name||'',id);
}

async function champions(){
 await load(['playoffs','games','playoffCareer','standingsCareer','standingsSeasons']);navActive('');
 const seasons=[...new Set(DATA.playoffs.map(x=>String(x.season)))].sort((a,b)=>+b-+a);
 const seasonCards=seasons.map(y=>{
  const result=playoffSeasonResults(y),champ=result.champion;
  const standing=(DATA.standingsSeasons||[]).find(x=>String(x.season)===y&&+x.franchise_id===+champ);
  const portrait=champ?ownerAvatar(champ,'fig-champion-portrait'):'';
  const pts=standing&&num(standing.games)>0?money(num(standing.points_for)/num(standing.games)):'–';
  const record=standing?`${num(standing.wins)}–${num(standing.losses)}`:'–';
  return `<a class="champion-season-card champion-season-link fig-championship-poster" href="#/playoffbracket/${y}">
    <div class="champion-year">${y}</div>
    <div class="champion-label">CHAMPION</div>
    ${portrait}
    <div class="champion-name">${champ?esc(playoffSeasonOwner(champ,y)):'Result not available'}</div>
    <div class="fig-champion-stat-row"><div><span>REGULAR SEASON</span><strong>${record}</strong></div><div><span>POINTS / GAME</span><strong>${pts}</strong></div></div>
    ${result.runnerUp?`<div class="champion-sub"><span>RUNNER-UP</span><strong>${esc(playoffSeasonOwner(result.runnerUp,y))}</strong></div>`:''}
    ${result.third?`<div class="champion-sub"><span>THIRD PLACE</span><strong>${esc(playoffSeasonOwner(result.third,y))}</strong></div>`:''}
    <div class="champion-open">VIEW PLAYOFF BRACKET →</div>
  </a>`;
 }).join('');
 const byId={};DATA.playoffCareer.forEach(x=>byId[+x.franchise_id]={...x});
 DATA.standingsCareer.forEach(t=>{if(!byId[+t.franchise_id])byId[+t.franchise_id]={franchise_id:+t.franchise_id,owner_name:t.owner_name,playoff_appearances:0,championships:0,finals_appearances:0,third_place_finishes:0,fourth_place_finishes:0,playoff_games:0,playoff_wins:0,playoff_losses:0,playoff_win_pct:0,playoff_point_differential:0}});
 const career=Object.values(byId).sort((a,b)=>num(b.championships)-num(a.championships)||num(b.finals_appearances)-num(a.finals_appearances)||num(b.playoff_wins)-num(a.playoff_wins)||num(a.franchise_id)-num(b.franchise_id));
 const rows=career.map((x,i)=>({rank:i+1,team:ownerLink(x.owner_name,x.franchise_id),titles:x.championships||0,finals:x.finals_appearances||0,apps:x.playoff_appearances||0,w:x.playoff_wins||0,l:x.playoff_losses||0,pct:pct(x.playoff_win_pct||0),_sort:{rank:i+1,team:displayOwnerName(x.owner_name,x.franchise_id),titles:x.championships||0,finals:x.finals_appearances||0,apps:x.playoff_appearances||0,w:x.playoff_wins||0,l:x.playoff_losses||0,pct:x.playoff_win_pct||0}}));
 app.innerHTML=hero('LEAGUE HISTORY','CHAMPIONS','Every league champion and the full playoff résumé.')+section('CHAMPIONS BY SEASON',`<div class="champions-grid">${seasonCards}</div>`)+section('PLAYOFF HISTORY',sortableTable([{label:'#',key:'rank'},{label:'TEAM',key:'team'},{label:'TITLES',key:'titles'},{label:'FINALS',key:'finals'},{label:'APPS',key:'apps'},{label:'W',key:'w'},{label:'L',key:'l'},{label:'WIN %',key:'pct'}],rows));
}

function playoffMatchCard(g,label=''){
 if(!g)return '<div class="bracket-empty">Game results unavailable.</div>';
 const winner=+g.winner_franchise_id;
 const row=(fid,name,score)=>`<div class="bracket-team ${+fid===winner?'winner':''}">${ownerAvatar(fid,'fig-bracket-avatar')}<span>${esc(displayOwnerName(name,fid))}</span><strong>${money(score)}</strong></div>`;
 return `<a class="bracket-match" href="#/game/${g.season}/${g.week}/${g.matchup_id}">${label?`<div class="bracket-match-label">${esc(label)}</div>`:''}${row(g.franchise_1,g.owner_1,g.score_1)}${row(g.franchise_2,g.owner_2,g.score_2)}<div class="bracket-open">VIEW MATCHUP & LINEUPS →</div></a>`;
}

async function playoffBracket(season){
 await load(['games','playoffs','standingsCareer','standingsSeasons']);navActive('');
 const y=String(season),results=playoffSeasonResults(y);
 if(!results.rounds.length){app.innerHTML=hero('PLAYOFF HISTORY',`${esc(y)} PLAYOFFS`,'No official championship bracket is available for this season.');return}
 const rounds=[...new Set(results.rounds.map(x=>num(x.playoff_round)))].sort((a,b)=>a-b);
 const first=results.rounds.filter(x=>num(x.playoff_round)===rounds[0]&&x.playoff_category==='Championship Path');
 const semi=results.rounds.filter(x=>num(x.playoff_round)===rounds[1]&&x.playoff_category==='Championship Path');
 const firstTeams=new Set(first.flatMap(x=>[+x.roster_a,+x.roster_b]));
 const semiTeams=new Set(semi.flatMap(x=>[+x.roster_a,+x.roster_b]));
 const byes=[...semiTeams].filter(id=>!firstTeams.has(id));
 const byeCards=byes.map(id=>`<div class="bracket-bye"><div class="bracket-match-label">FIRST-ROUND BYE</div>${ownerAvatar(id,'fig-bracket-avatar')}<strong>${esc(playoffSeasonOwner(id,y))}</strong></div>`).join('');
 const firstHtml=`<div class="bracket-round"><h2 class="bracket-round-title">ROUND 1</h2>${byeCards}${first.map(x=>playoffMatchCard(x.game,'WEEK '+x.week)).join('')||'<div class="bracket-empty">No first-round games.</div>'}</div>`;
 const semiHtml=`<div class="bracket-round"><h2 class="bracket-round-title">SEMIFINALS</h2>${semi.map(x=>playoffMatchCard(x.game,'WEEK '+x.week)).join('')||'<div class="bracket-empty">No semifinal games.</div>'}</div>`;
 const finalHtml=`<div class="bracket-round bracket-finals"><h2 class="bracket-round-title">FINALS</h2>${playoffMatchCard(results.title?.game,'CHAMPIONSHIP')}${playoffMatchCard(results.bronze?.game,'THIRD PLACE')}</div>`;
 const podium=`<div class="playoff-podium">${[['CHAMPION',results.champion],['RUNNER-UP',results.runnerUp],['THIRD PLACE',results.third]].map(([label,id])=>`<div><span>${label}</span>${id?ownerAvatar(id,'fig-bracket-podium-photo'):''}<strong>${id?ownerLink(playoffSeasonOwner(id,y),id):'Result not available'}</strong></div>`).join('')}</div>`;
 app.innerHTML=hero('PLAYOFF BRACKET',`${esc(y)} PLAYOFFS`,'Official championship-path results. Select any played matchup to see starters and the bench.')+podium+`<section class="section playoff-bracket-section"><div class="playoff-bracket">${firstHtml}${semiHtml}${finalHtml}</div></section>`;
}

async function gamesArchive(){
 await load(['allGames','standingsCareer']);navActive('');
 // Archived games only: this data source does not contain live in-progress weeks.
 const all=DATA.allGames||[];
 const years=[...new Set(all.map(g=>String(g.season)))].sort((a,b)=>+b-+a);
 const teams=[...(DATA.standingsCareer||[])].sort((a,b)=>+a.franchise_id-+b.franchise_id);
 let season='all',team=String(teams[0]?.franchise_id??''),visible=40;
 const seasonPills=[{value:'all',label:'ALL SEASONS'},...years.map(y=>({value:y,label:y}))];
 const teamPills=teams.map(t=>({value:t.franchise_id,label:displayOwnerName(t.owner_name,t.franchise_id)}));
 app.innerHTML=hero('LEAGUE ARCHIVE','GAME ARCHIVE','Final scores and starting lineups from every completed league matchup.')+
   `<section class="section fig-archive-page">
    
    <div class="control-label">SEASON</div>${pills('gameSeason',seasonPills,season)}
    <div class="control-label spaced">TEAM</div>${pills('gameTeam',teamPills,team)}
    <div id="gameArchiveBody" class="fig-archive-results"></div>
   </section>`;
 const resultRoot=$('#gameArchiveBody');
 const filtered=()=>{
  let gs=all;
  if(season!=='all')gs=gs.filter(g=>String(g.season)===String(season));
  gs=gs.filter(g=>+g.franchise_1===+team||+g.franchise_2===+team);
  return [...gs].sort((a,b)=>+b.season-+a.season||+b.week-+a.week||+a.matchup_id-+b.matchup_id);
 };
 const makeCard=g=>{
  const score1=num(g.score_1),score2=num(g.score_2);
  const winner=score1===score2?0:score1>score2?+g.franchise_1:+g.franchise_2;
  const winnerText=winner?displayOwnerName(winner===+g.franchise_1?g.owner_1:g.owner_2,winner):'Tie';
  const phase=g.game_type==='Regular Season'?'REGULAR SEASON':'POSTSEASON';
  const teamLine=(id,name,score)=>`<div class="fig-archive-team ${winner===+id?'fig-archive-winner':''}">
    ${ownerAvatar(id,'fig-archive-avatar')}
    <span class="fig-archive-name">${esc(displayOwnerName(name,id))}</span>
    <span class="fig-archive-result">${winner===+id?'<span class="fig-archive-win-mark" aria-label="Winner">W</span>':'<span class="fig-archive-win-mark fig-archive-win-placeholder" aria-hidden="true">W</span>'}<strong class="fig-archive-score">${money(score)}</strong></span>
   </div>`;
  return `<a class="fig-archive-game" href="#/game/${encodeURIComponent(g.season)}/${encodeURIComponent(g.week)}/${encodeURIComponent(g.matchup_id)}"
   aria-label="${esc(displayOwnerName(g.owner_1,g.franchise_1))} ${money(score1)} versus ${esc(displayOwnerName(g.owner_2,g.franchise_2))} ${money(score2)}, ${g.season} week ${g.week}; view lineups">
   <div class="fig-archive-game-top"><span class="fig-archive-week">${esc(g.season)} <b>WEEK ${esc(g.week)}</b></span><span class="fig-archive-phase">${phase}</span></div>
   <div class="fig-archive-scoreboard">
    ${teamLine(g.franchise_1,g.owner_1,score1)}
    ${teamLine(g.franchise_2,g.owner_2,score2)}
   </div>
   <div class="fig-archive-game-bottom"><span class="fig-archive-final">FINAL <b>·</b> ${esc(winnerText)} ${winner?'won by '+money(Math.abs(score1-score2)):'tied'}</span>
    <span class="fig-archive-open">VIEW LINEUPS →</span>
   </div>
  </a>`;
 };
 const render=()=>{
  const gs=filtered();
  const shown=Math.min(visible,gs.length);
  resultRoot.innerHTML=`<div class="fig-archive-summary"><div><b>${gs.length.toLocaleString()} MATCHUPS</b><span>Most recent first · completed games only</span></div><span class="fig-archive-final-pill">FINAL SCORES</span></div>
   <div class="fig-archive-grid">${gs.slice(0,shown).map(makeCard).join('')||'<div class="empty">No completed games match those filters.</div>'}</div>
   <div class="fig-archive-paging"><span class="fig-archive-count">Showing ${shown.toLocaleString()} of ${gs.length.toLocaleString()} games</span>
    ${shown<gs.length?'<button class="fig-archive-more" type="button" id="figArchiveMore">SHOW 40 MORE ↓</button>':''}
   </div>`;
  $('#figArchiveMore')?.addEventListener('click',()=>{visible+=40;render()});
 };
 bindPills('gameSeason',v=>{season=v;visible=40;render()});
 bindPills('gameTeam',v=>{team=v;visible=40;render()});
 render();
}
async function standings(){
 await load(['standingsCareer','standingsSeasons','allPlayCareer','luckSeasons','teamSeasonMaster']);navActive('standings');
 const years=[...new Set(DATA.teamSeasonMaster.map(x=>x.season))].sort((a,b)=>b-a);let season='career',view='actual';
 app.innerHTML=hero('LEAGUE TABLE','STANDINGS','Actual results, all-play performance, Max PF and the luck hiding underneath the record. Click any header to sort.')+`<section class="section"><div class="control-label">SEASON</div>${pills('seasonPills',[{value:'career',label:'ALL-TIME'},...years.map(y=>({value:y,label:y}))],season)}<div class="control-label spaced">VIEW</div>${pills('standView',[{value:'actual',label:'ACTUAL'},{value:'allplay',label:'ALL-PLAY'},{value:'luck',label:'LUCK'}],view)}<div id="standingsTable" class="control-output"></div></section>`;
 const render=()=>{$('#standingsTable').innerHTML=standingsTableFor(season,view)};
 bindPills('seasonPills',v=>{season=v;render()});bindPills('standView',v=>{view=v;render()});render();
}

async function teams(){
 await load(['standingsCareer']);navActive('teams');const rows=[...DATA.standingsCareer].sort((a,b)=>+a.franchise_id-+b.franchise_id);
 app.innerHTML=hero('TEN FRANCHISES','THE TEAMS','Every franchise has a complete history of results, players and matchups.')+section('FRANCHISE DIRECTORY',`<div class="team-grid">${rows.map(x=>`<a class="team-card" href="#/team/${x.franchise_id}">${ownerAvatar(x.franchise_id,"team-card-photo")}<div class="team-name">${esc(displayOwnerName(x.owner_name,x.franchise_id))}${ownerBadges(x.franchise_id)}</div><div class="team-record">${x.wins}-${x.losses} • ${pct(x.win_pct)}</div><div class="team-meta"><span><strong>${money(x.points_for)}</strong>Points</span><span><strong>${num(x.point_differential)>=0?'+':''}${money(x.point_differential)}</strong>Diff</span></div></a>`).join('')}</div>`);
}


function figTeamRecordBookMarkup(fid){
 const id=Number(fid);
 const excludedStreakTypes=new Set(['100+ Points','180+ Points','190+ Points']);
 const complete=finalRecordSeasons();
 const seasonMasters=(DATA.teamSeasonMaster||[]).filter(x=>+x.franchise_id===id&&complete.has(String(x.season)));
 const games=(DATA.games||[]);
 const teamWeeks=games.flatMap(g=>[
  {id:+g.franchise_1,season:String(g.season),week:+g.week,type:g.game_type,score:num(g.score_1),against:num(g.score_2),matchup_id:g.matchup_id},
  {id:+g.franchise_2,season:String(g.season),week:+g.week,type:g.game_type,score:num(g.score_2),against:num(g.score_1),matchup_id:g.matchup_id}
 ]);
 const gameHref=x=>`#/game/${x.season}/${x.week}/${x.matchup_id}`;
 const mark=v=>typeof v==='number'?money(v):esc(v??'–');
 const isTrue=x=>x===true||String(x).toLowerCase()==='true';
 const rankLabel=(rank,tied)=>rank?(tied?'T':'#')+rank:'–';
 const placement=(rows,item,key='value')=>{
  if(!item||!num(item[key]))return {rank:null,tied:false};
  const sorted=[...rows].filter(x=>num(x[key])!==0).sort((a,b)=>num(b[key])-num(a[key]));
  const ahead=sorted.filter(x=>num(x[key])>num(item[key])).length;
  const tied=sorted.filter(x=>sameRecordValue(x[key],item[key])).length>1;
  return {rank:ahead+1,tied};
 };
 const bestThree=(rows,asc=false)=>[...rows].sort((a,b)=>(asc?num(a.value)-num(b.value):num(b.value)-num(a.value))||num(b.season)-num(a.season)||num(b.week)-num(a.week)).slice(0,3);
 const bySeason=(weekly,selector,skipZero=true)=>{
  const groups=new Map();
  for(const x of weekly.filter(y=>y.id===id)){
   if(!groups.has(x.season))groups.set(x.season,[]);
   groups.get(x.season).push(x);
  }
  const items=[];
  for(const [season,rows] of groups){
   const value=selector(rows,season);
   if(!Number.isFinite(value)||(skipZero&&value<=0))continue;
   items.push({value,season,label:season+' SEASON',href:`#/teamseason/${id}/${season}`});
  }
  return bestThree(items);
 };
 const median=vals=>{const a=vals.slice().sort((a,b)=>a-b);return a.length?(a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2):0};
 const seasonalCareerHistory=(cat,view)=>{
  const scoped=teamWeeks.filter(x=>view==='Regular Season'?x.type==='Regular Season':x.type!=='Regular Season');
  if(cat==='Career Highest Score'||cat==='Career Lowest Score'){
   return bestThree(scoped.filter(x=>x.id===id).map(x=>({value:x.score,season:x.season,week:x.week,label:x.season+' · WEEK '+x.week,href:gameHref(x)})),cat==='Career Lowest Score');
  }
  if(cat==='Total All-Play Wins')return bestThree(seasonMasters.map(x=>({value:num(x.all_play_wins),season:String(x.season),label:x.season+' SEASON',href:`#/teamseason/${id}/${x.season}`})).filter(x=>x.value>0));
  const thresholdMatch=cat.match(/^Career (\d+)\+ Point Games$/);
  if(thresholdMatch)return bySeason(scoped,rows=>rows.filter(x=>x.score>=Number(thresholdMatch[1])).length);
  if(cat==='Career Points Scored')return bySeason(scoped,rows=>rows.reduce((s,x)=>s+x.score,0));
  if(cat==='Career Point Differential')return bySeason(scoped,rows=>rows.reduce((s,x)=>s+x.score-x.against,0),false);
  if(cat==='Career Median Score')return bySeason(scoped,rows=>median(rows.map(x=>x.score)));
  const bombs=cat.match(/^(5|20|30|40|50) BOMBS$/);
  if(bombs){
   const countBySeason=new Map();
   for(const x of (DATA.playerLog||[])){
    if(+x.franchise_id!==id||(view==='Regular Season'?x.game_type!=='Regular Season':x.game_type==='Regular Season'))continue;
    if(!bombMatch(cat,x.starter_points))continue;
    const year=String(x.season);
    countBySeason.set(year,(countBySeason.get(year)||0)+1);
   }
   return bestThree([...countBySeason].map(([season,value])=>({value,season,label:season+' SEASON',href:`#/teamseason/${id}/${season}`})));
  }
  return [];
 };
 const buildCareer=view=>{
  const grouped=new Map();
  for(const row of cleanTeamRecordRows(view)){
   if(!grouped.has(row.category))grouped.set(row.category,[]);
   grouped.get(row.category).push(row);
  }
  const items=[];
  for(const [category,rows] of grouped){
   const me=rows.find(x=>+x.franchise_id===id);
   const valid=rows.filter(x=>num(x.value)!==0);
   const hasData=me&&num(me.value)!==0;
   const rank=hasData?{rank:num(me.rank),tied:valid.some(x=>x!==me&&sameRecordValue(x.value,me.value))}:{rank:null,tied:false};
   const href=`#/record/team/${encodeURIComponent(category)}/${encodeURIComponent(view)}`;
   items.push({title:category,value:hasData?num(me.value):null,rank:rank.rank,tied:rank.tied,
    href,scope:view==='Playoffs'?'PLAYOFF RECORD':'REGULAR-SEASON RECORD',top:[]});
  }
  return items;
 };
 const buildSeason=()=>{
  const raw=(DATA.singleSeasonRecords||[]).filter(x=>!redundantScoreAverageRecord(x)&&!excludedSingleSeasonRecord(x)&&complete.has(String(x.season))&&!['games_100'].includes(String(x.metric||''))&&!/100\+ point games/i.test(String(x.record_category||''))).concat(singleSeasonBombRows().filter(x=>complete.has(String(x.season))));
  const groups=new Map();
  for(const x of raw){
   if(!groups.has(x.record_category))groups.set(x.record_category,[]);
   groups.get(x.record_category).push(x);
  }
  const items=[];
  for(const [category,rows] of groups){
   const ranked=[...rows].filter(x=>num(x.value)!==0).sort((a,b)=>num(b.value)-num(a.value)||num(b.season)-num(a.season)||num(a.franchise_id)-num(b.franchise_id));
   const owned=ranked.filter(x=>+x.franchise_id===id);
   const top=owned.slice(0,3).map(x=>{
    const place=placement(ranked,x);
    return {value:num(x.value),label:String(x.season)+' SEASON',href:`#/breakdown/season/${encodeURIComponent(category)}/${id}/${x.season}`,league:rankLabel(place.rank,place.tied)};
   });
   const best=owned[0]||null,place=placement(ranked,best);
   items.push({title:category,value:best?num(best.value):null,rank:place.rank,tied:place.tied,
    href:`#/singleseasons/${encodeURIComponent(category)}`,scope:'SINGLE-SEASON RECORD',top,unit:'TOP 3 SEASONS'});
  }
  return items;
 };
 const buildStreak=()=>{
  const raw=(DATA.websiteStreaks||[]).filter(x=>x.streak_mode==='Career Games'&&num(x.length)>=2&&!excludedStreakTypes.has(String(x.streak_type)));
  const groups=new Map();
  for(const x of raw){
   if(!groups.has(x.streak_type))groups.set(x.streak_type,[]);
   groups.get(x.streak_type).push(x);
  }
  const items=[];
  for(const [type,rows] of groups){
   const ordered=[...rows].sort((a,b)=>num(b.length)-num(a.length)||num(b.total_points)-num(a.total_points));
   const owned=ordered.filter(x=>+x.franchise_id===id);
   const streakHref=x=>`#/breakdown/streak/${encodeURIComponent(type)}/${encodeURIComponent(x.streak_mode)}/${id}/${x.start_season}/${x.start_week}/${x.end_season}/${x.end_week}`;
   const top=owned.slice(0,3).map(x=>{
    const overall=placement(rows,x,'length');
    return {value:num(x.length),label:`${x.start_season} W${x.start_week} → ${x.end_season} W${x.end_week}`,
     href:streakHref(x),league:rankLabel(overall.rank,overall.tied),extra:isTrue(x.active)?'ACTIVE':'ENDED'};
   });
   const best=owned[0]||null,place=placement(rows,best,'length');
   items.push({title:type.toUpperCase()+' STREAK',value:best?num(best.length):null,rank:place.rank,tied:place.tied,
    href:`#/streak/${encodeURIComponent(type)}/Career%20Games`,
    scope:'CAREER STREAK RECORD',top,unit:'TOP 3 STREAKS',suffix:' WKS'});
  }
  return items;
 };
 const buildSpecial=view=>{
  const viewWeeks=teamWeeks.filter(x=>view==='Regular Season'?x.type==='Regular Season':x.type!=='Regular Season');
  const highWeeks=view==='Regular Season'?teamWeeks:viewWeeks;
  const weekPlace=(all,chosen,ascending=false)=>{
   const values=all.map(x=>x.score).sort((a,b)=>ascending?a-b:b-a);
   const target=chosen.score;
   const ahead=values.filter(v=>ascending?v<target:v>target).length;
   return {rank:ahead+1,tied:values.filter(v=>sameRecordValue(v,target)).length>1};
  };
  const specificWeek=(cat,weekList,ascending,kind)=>{
   const mine=weekList.filter(x=>x.id===id);
   const personal=bestThree(mine.map(x=>({value:x.score,score:x.score,season:x.season,week:x.week,href:gameHref(x),label:x.season+' · WEEK '+x.week})),ascending);
   const top=personal.map(x=>{
    const place=weekPlace(weekList,x,ascending);
    return {...x,league:rankLabel(place.rank,place.tied)};
   });
   const best=top[0]||null,place=best?weekPlace(weekList,best,ascending):{rank:null,tied:false};
   return {title:cat,value:best?best.value:null,rank:place.rank,tied:place.tied,
    href:`#/special/${kind}/${encodeURIComponent(view)}`,scope:'WEEKLY RECORD',top,unit:ascending?'LOWEST 3 TEAM WEEKS':'HIGHEST 3 TEAM WEEKS'};
  };
  const result=[
   specificWeek('HIGHEST SCORING WEEK',highWeeks,false,'teamweeks'),
   specificWeek('LOWEST SCORING WEEK',viewWeeks,true,'teamweeks-low')
  ];
  if(view==='Playoffs')return result;
  // Reproduce the same completed-week top-three logic as the league's record gallery.
  const byWeek=new Map();
  for(const x of viewWeeks){
   const key=x.season+'|'+x.week;
   if(!byWeek.has(key))byWeek.set(key,[]);
   byWeek.get(key).push(x);
  }
  const counts=new Map();
  for(const rows of byWeek.values()){
   const ordered=[...rows].sort((a,b)=>b.score-a.score);
   ordered.forEach((x,i)=>{
    const key=x.id+'|'+x.season;
    if(!counts.has(key))counts.set(key,{id:x.id,season:x.season,high:0,top3:0});
    const target=counts.get(key);
    if(i===0)target.high++;
    if(i<3)target.top3++;
   });
  }
  const allCareer=(DATA.standingsCareer||[]).map(x=>({
   id:+x.franchise_id,
   high:[...counts.values()].filter(y=>y.id===+x.franchise_id).reduce((v,y)=>v+y.high,0),
   top3:[...counts.values()].filter(y=>y.id===+x.franchise_id).reduce((v,y)=>v+y.top3,0)
  }));
  for(const metric of ['high','top3']){
   const item=allCareer.find(x=>x.id===id);
   const count=item?item[metric]:0;
   const place=item&&count>0?placement(allCareer,item,metric):{rank:null,tied:false};
   const top=bestThree([...counts.values()].filter(x=>x.id===id&&x[metric]>0).map(x=>({
    value:x[metric],season:x.season,label:x.season+' SEASON',href:`#/teamseason/${id}/${x.season}`
   })));
   const title=metric==='high'?'WEEKLY HIGH SCORES':'TOP-3 WEEKLY SCORES';
   result.push({title,value:count>0?count:null,rank:place.rank,tied:place.tied,
    href:`#/special/${metric==='high'?'highscores':'top3'}/${encodeURIComponent(view)}`,
    scope:'WEEKLY RECORD',top,unit:'TOP 3 SEASONS'});
  }
  return result;
 };
 const sets=[
  {key:'regular',label:'REGULAR SEASON',items:[...buildCareer('Regular Season'),...buildSpecial('Regular Season')]},
  {key:'playoffs',label:'PLAYOFFS',items:[...buildCareer('Playoffs'),...buildSpecial('Playoffs')]},
  {key:'season',label:'SINGLE SEASON',items:buildSeason()},
  {key:'streaks',label:'STREAKS',items:buildStreak()}
 ];
 const ordered=items=>items.sort((a,b)=>(a.rank??Infinity)-(b.rank??Infinity)||a.title.localeCompare(b.title));
 const renderCard=(x,i,view)=>{
  const showHistory=view==='season'||view==='streaks';
  const primaryLabel=view==='regular'?'REGULAR SEASON TOTAL':view==='playoffs'?'PLAYOFF TOTAL':view==='season'?'SINGLE-SEASON BEST':'LONGEST STREAK';
  const tone=['mint','blue','gold','coral'][i%4];
  const rows=x.top.length?x.top.map((r,index)=>
   `<a class="fig-tr-best-row" href="${esc(r.href||x.href)}"><span class="fig-tr-best-rank">${index+1}</span>`+
   `<span class="fig-tr-best-info"><strong>${esc(r.label)}</strong>${r.league?`<small>LEAGUE ${esc(r.league)}</small>`:''}${r.extra?`<small>${esc(r.extra)}</small>`:''}</span>`+
   `<b>${mark(r.value)}${x.suffix||''}</b></a>`).join(''):
   '<div class="fig-tr-no-history">No qualifying performance yet.</div>';
  const historyMarkup=showHistory?`<div class="fig-tr-history-heading">${esc(x.unit)}</div><div class="fig-tr-history">${rows}</div>`:'';
  return `<article class="fig-tr-card fig-tr-${tone}${showHistory?'':' fig-tr-compact'}">
   <div class="fig-tr-card-head"><span>${esc(x.scope)}</span><span class="${x.rank===1?'fig-tr-leader':''}">${x.rank?'LEAGUE '+rankLabel(x.rank,x.tied):'UNRANKED'}</span></div>
   <div class="fig-tr-primary">${ownerAvatar(id,'fig-tr-photo')}<div class="fig-tr-primary-copy"><h3>${esc(x.title)}</h3><strong>${x.value===null?'–':mark(x.value)}${x.value===null?'':x.suffix||''}</strong><small>${x.value===null?'NO QUALIFYING RECORD':esc(primaryLabel)}</small></div></div>
   ${historyMarkup}
   <a class="fig-tr-open" href="${esc(x.href)}">VIEW FULL LEADERBOARD <span aria-hidden="true">→</span></a>
  </article>`;
 };
 const nav='<div class="fig-tr-filters" role="group" aria-label="Team record categories">'+
  sets.map(({key,label})=>({key,label})).map((x,i)=>
  `<button type="button" data-team-book-view="${x.key}" aria-pressed="${i===0?'true':'false'}" class="${i===0?'active':''}">${x.label}</button>`).join('')+'</div>';
 const panels=sets.map(set=>
  `<section class="fig-tr-section" data-team-book-section="${set.key}"${set.key==='regular'?'':' hidden'}>`+
  `<div class="fig-tr-section-head"><h2>${set.key==='streaks'?'STREAK RECORDS':set.key==='season'?'SINGLE-SEASON RECORDS':set.label+' RECORDS'}</h2><span>${set.items.length} CATEGORIES</span></div>`+
  `<div class="fig-tr-grid">${ordered(set.items).map((item,i)=>renderCard(item,i,set.key)).join('')}</div></section>`).join('');
 return `<div class="fig-team-record-book"><div class="fig-tr-page-head"><div class="eyebrow">FRANCHISE ARCHIVE</div><h2>TEAM RECORD BOOK</h2></div>${nav}${panels}</div>`;
}

async function team(id,selectedTab,selectedDraftYear){
 id=+id;
 await load(['leagueSettings','standingsCareer','teamSeasonMaster','franchiseCareer','positions','currentRoster','currentPicks','websiteStreaks','teamSeasonTop3','completedAccomplishments','singleSeasonRecords','records','playerLog','games','weeklyRanks','raValues','draftPicks','draftAudit','draftValue']);
 navActive('teams');
 const c=DATA.standingsCareer.find(x=>+x.franchise_id===id);
 if(!c){app.innerHTML='<div class="empty">Unknown franchise.</div>';return}
 const years=[...new Set(DATA.teamSeasonMaster.filter(x=>+x.franchise_id===id).map(x=>+x.season))].sort((a,b)=>b-a);
 const latest=Math.max(...years);
 const currentRoster=DATA.currentRoster.filter(x=>+x.franchise_id===id);
 const currentPicks=DATA.currentPicks.filter(x=>+x.current_franchise_id===id&&+x.pick_season>latest).sort((a,b)=>+a.pick_season-+b.pick_season||+a.round-+b.round||+a.original_franchise_id-+b.original_franchise_id);
 const career=DATA.franchiseCareer.filter(x=>+x.franchise_id===id);
 const activeStreaks=DATA.websiteStreaks.filter(x=>+x.franchise_id===id&&(x.active===true||String(x.active).toLowerCase()==='true')&&num(x.length)>=2).sort((a,b)=>num(b.length)-num(a.length));
 const streakTop=[];
 for(const s of DATA.websiteStreaks.filter(x=>+x.franchise_id===id&&num(x.length)>=2)){
   const peers=DATA.websiteStreaks.filter(x=>x.streak_type===s.streak_type&&x.streak_mode===s.streak_mode&&num(x.length)>=2).sort((a,b)=>num(b.length)-num(a.length)||num(b.total_points)-num(a.total_points));
   const targetIndex=peers.findIndex(x=>+x.franchise_id===id&&x.start_season===s.start_season&&x.start_week===s.start_week&&x.length===s.length);
   if(targetIndex<0)continue;
   const targetLength=num(s.length);let rank=1;for(let i=0;i<targetIndex;i++){if(num(peers[i].length)>targetLength)rank=i+2;}
   const tied=peers.filter(x=>num(x.length)===targetLength).length>1;
   if(rank<=3)streakTop.push({...s,_rank:rank,_tied:tied});
 }
 // Team snapshot uses regular-season records only. The separate playoff record book remains available.
 // Keep career streak history intact; it is independent of scoring view.
 const view='Regular Season';
 const records=cleanTeamRecordRows(view);
 const careerTopRecords=records.filter(x=>+x.franchise_id===id&&num(x.rank)<=3&&num(x.value)>0).map(x=>({
   source:'career',rank:x.rank,label:x.category,value:x.value,view,
   tied:records.filter(y=>y.category===x.category&&sameRecordValue(y.value,x.value)).length>1,
   href:'#/breakdown/teamrecord/'+encodeURIComponent(x.category)+'/'+encodeURIComponent(view)+'/'+id
  }));
 const scopedSpecialRows=(()=>{
   const teamWeeks=[];
   (DATA.games||[]).filter(g=>g.game_type==='Regular Season').forEach(g=>{
    teamWeeks.push({franchise_id:+g.franchise_1,owner:g.owner_1,value:num(g.score_1),season:g.season,week:g.week,matchup_id:g.matchup_id});
    teamWeeks.push({franchise_id:+g.franchise_2,owner:g.owner_2,value:num(g.score_2),season:g.season,week:g.week,matchup_id:g.matchup_id});
   });
   const rankRows=(rows,descending=true)=>{
    const sorted=[...rows].sort((a,b)=>descending?num(b.value)-num(a.value):num(a.value)-num(b.value));
    let prev=null,rank=0;
    return sorted.map((x,i)=>{if(prev===null||!sameRecordValue(x.value,prev))rank=i+1;prev=x.value;
     return {...x,rank,tied:sorted.filter(y=>sameRecordValue(y.value,x.value)).length>1}});
   };
   const viewKey=encodeURIComponent(view);
   // Highest Scoring Week is the lone all-games exception in team Records.
   // Keep lowest weeks, top-3 finishes and weekly highs regular-season-only.
   const allWeeks=(DATA.games||[]).flatMap(g=>[
    {franchise_id:+g.franchise_1,owner:g.owner_1,value:num(g.score_1),season:g.season,week:g.week,game_type:g.game_type,matchup_id:g.matchup_id},
    {franchise_id:+g.franchise_2,owner:g.owner_2,value:num(g.score_2),season:g.season,week:g.week,game_type:g.game_type,matchup_id:g.matchup_id}
   ]);
   const highRows=rankRows(allWeeks,true).map(x=>({...x,view,label:'HIGHEST SCORING WEEK',href:`#/game/${x.season}/${x.week}/${x.matchup_id}`}));
   const lowRows=rankRows(teamWeeks,false).map(x=>({...x,view,label:'LOWEST SCORING WEEK',href:`#/game/${x.season}/${x.week}/${x.matchup_id}`}));
   const weekly={};(DATA.standingsCareer||[]).forEach(x=>weekly[+x.franchise_id]={franchise_id:+x.franchise_id,owner:x.owner_name,high:0,top3:0});
   const byWeek={};teamWeeks.forEach(x=>(byWeek[x.season+'-'+x.week]??=[]).push(x));
   Object.values(byWeek).forEach(rows=>{rows.sort((a,b)=>num(b.value)-num(a.value));rows.forEach((x,i)=>{
    if(weekly[x.franchise_id]){if(i===0)weekly[x.franchise_id].high++;if(i<3)weekly[x.franchise_id].top3++}
   })});
   const weeklyRows=Object.values(weekly);
   const highCountRows=rankRows(weeklyRows.map(x=>({franchise_id:x.franchise_id,owner:x.owner,value:x.high})),true)
    .map(x=>({...x,view,label:'WEEKLY HIGH SCORES',href:`#/breakdown/weekly/highscores/${viewKey}/${x.franchise_id}`}));
   const top3CountRows=rankRows(weeklyRows.map(x=>({franchise_id:x.franchise_id,owner:x.owner,value:x.top3})),true)
    .map(x=>({...x,view,label:'TOP-3 WEEKLY SCORES',href:`#/breakdown/weekly/top3/${viewKey}/${x.franchise_id}`}));
   return [...highRows,...lowRows,...highCountRows,...top3CountRows];
 })();
 // Preserve secondary leaderboard placements for single-week records instead of collapsing a
 // franchise to only its best occurrence. Highest/lowest scoring weeks show every top-10 slot
 // occupied by this franchise; aggregate weekly-count records remain top-3 franchise records.
 const specialTopRecords=scopedSpecialRows.filter(x=>{
   if(+x.franchise_id!==id||num(x.value)<0)return false;
   if(x.label==='HIGHEST SCORING WEEK'||x.label==='LOWEST SCORING WEEK')return num(x.rank)<=10;
   return num(x.rank)<=3;
 }).map(x=>({source:'special',rank:x.rank,label:x.label,value:x.value,season:x.season,week:x.week,game_type:x.game_type,view:x.view,tied:x.tied,href:x.href}));
 // Career/aggregate categories have one meaningful row per franchise, so dedupe those by label.
 // Single-week special rows are intentionally NOT deduped because #1, #2, #3, etc. are separate
 // record-book placements that should all appear on the franchise snapshot.
 const teamTopMap=new Map();for(const r of careerTopRecords){const key=String(r.view)+'|'+String(r.label);const prev=teamTopMap.get(key);if(!prev||num(r.rank)<num(prev.rank)||(num(r.rank)===num(prev.rank)&&num(r.value)>num(prev.value)))teamTopMap.set(key,r)}
 const teamTopRecords=[...teamTopMap.values(),...specialTopRecords].sort((a,b)=>figTeamSnapshotRankCompare(a,b)||String(a.label).localeCompare(String(b.label))||num(b.value)-num(a.value));
 const completeTeamSeasons=finalRecordSeasons();
 const allSeasonRecordRowsRaw=DATA.singleSeasonRecords.filter(x=>!redundantScoreAverageRecord(x)&&!excludedSingleSeasonRecord(x)&&completeTeamSeasons.has(String(x.season))&&num(x.value)>0&&!['games_100'].includes(String(x.metric||''))&&!/100\+ point games/i.test(String(x.record_category||''))).concat(singleSeasonBombRows().filter(x=>num(x.value)>0));
 // Re-rank every single-season category AFTER removing active/incomplete seasons. The exported
 // rank can include the live 2026 season, which made completed 2025 records appear as #2/#3 on
 // team pages even when they are #1 in the completed-season record book.
 const allSeasonRecordRows=[];
 [...new Set(allSeasonRecordRowsRaw.map(x=>x.record_category))].forEach(cat=>{
   const ranked=allSeasonRecordRowsRaw.filter(x=>x.record_category===cat).sort((a,b)=>num(b.value)-num(a.value)||num(b.season)-num(a.season)||num(a.franchise_id)-num(b.franchise_id));
   let prev=null,rank=0;
   ranked.forEach((x,i)=>{if(prev===null||!sameRecordValue(x.value,prev))rank=i+1;prev=x.value;allSeasonRecordRows.push({...x,rank})});
 });
 const seasonTopRecords=allSeasonRecordRows.filter(x=>+x.franchise_id===id&&num(x.rank)<=3).map(x=>({...x,tied:allSeasonRecordRows.filter(y=>y.record_category===x.record_category&&sameRecordValue(y.value,x.value)).length>1})).sort((a,b)=>figTeamSnapshotRankCompare(a,b)||num(b.season)-num(a.season)||String(a.record_category).localeCompare(String(b.record_category)));
 const accomplishments=DATA.completedAccomplishments.filter(x=>+x.franchise_id===id).sort((a,b)=>num(b.importance)-num(a.importance)||num(b.season)-num(a.season));
 const latestSeasonRow=DATA.teamSeasonMaster.find(x=>+x.franchise_id===id&&+x.season===latest)||{};
 const careerRows=DATA.standingsCareer.map(x=>({...x,avg_score:num(x.points_for)/Math.max(1,num(x.games)),avg_pa:num(x.points_against)/Math.max(1,num(x.games))}));
 const weeklyCareer={};DATA.standingsCareer.forEach(x=>weeklyCareer[+x.franchise_id]={franchise_id:+x.franchise_id,high:0,top3:0});DATA.weeklyRanks.forEach(x=>{const z=weeklyCareer[+x.franchise_id];if(z){if(x.weekly_high_score===true||String(x.weekly_high_score).toLowerCase()==='true')z.high++;if(x.weekly_top_3===true||String(x.weekly_top_3).toLowerCase()==='true')z.top3++}});const weeklyCareerRows=Object.values(weeklyCareer);
 const meCareer=careerRows.find(x=>+x.franchise_id===id)||{};const meWeekly=weeklyCareer[id]||{high:0,top3:0};
 const careerStats=[
  {label:'RECORD',value:`${c.wins}-${c.losses}`,rank:null,accent:'mint'},
  {label:'WINNING %',value:pct(c.win_pct),rank:rankValue(careerRows,id,x=>num(x.win_pct)),accent:'blue'},
  {label:'CAREER POINTS',value:money(c.points_for),rank:rankValue(careerRows,id,x=>num(x.points_for)),accent:'gold'},
  {label:'POINT DIFF',value:`${num(c.point_differential)>=0?'+':''}${money(c.point_differential)}`,rank:rankValue(careerRows,id,x=>num(x.point_differential)),accent:'coral'},
  {label:'AVG SCORE',value:money(meCareer.avg_score),rank:rankValue(careerRows,id,x=>num(x.avg_score)),accent:'mint'},
  {label:'AVG PTS AG',value:money(meCareer.avg_pa),rank:rankValue(careerRows,id,x=>num(x.avg_pa),false),accent:'blue'},
  {label:'WEEKS #1',value:meWeekly.high,rank:rankValue(weeklyCareerRows,id,x=>num(x.high)),accent:'gold'},
  {label:'TOP-3 WEEKS',value:meWeekly.top3,rank:rankValue(weeklyCareerRows,id,x=>num(x.top3)),accent:'coral'}
 ];
 const careerStatsHtml=careerStats.map(x=>{const href=x.label==='WEEKS #1'?`#/breakdown/weekly/highscores/Regular%20Season/${id}`:x.label==='TOP-3 WEEKS'?`#/breakdown/weekly/top3/Regular%20Season/${id}`:`#/breakdown/teamrecord/${encodeURIComponent(x.label)}/Regular%20Season/${id}`;return `<a class="team-stat-tile stat-${x.accent} fig-team-stat-link" href="${href}" aria-label="View ${esc(x.label)} game history"><span>${x.label}</span><strong>${x.value}</strong>${x.rank?`<em>RANK: #${x.rank}</em>`:''}</a>`}).join('');
 const championshipBanners=figTeamChampionshipBanners(id);
 const teamHeader=`<section class="team-profile-shell"><div class="team-profile-top${championshipBanners?' fig-has-championships':''}">${ownerAvatar(id,"team-profile-photo")}<div class="team-profile-copy"><div class="eyebrow">FRANCHISE ARCHIVE</div><h1>${displayOwnerName(c.owner_name,id)}</h1><div class="team-profile-sub">${c.wins}-${c.losses} CAREER RECORD</div></div>${championshipBanners}</div>${championshipBanners?'<div class="fig-team-championship-mobile">'+championshipBanners+'</div>':''}${raTeamPanel(id)}<div class="dm-team-quicklinks"><a href="#/stock-market/${id}">STOCK HISTORY →</a></div><div class="career-stats-title"><span></span><h2>CAREER STATS</h2><span></span></div><div class="team-career-stats">${careerStatsHtml}</div><div class="tabs team-profile-tabs" id="teamTabs"><button class="active" data-tab="records">RECORD SNAPSHOT</button><button data-tab="teamrecords">TEAM RECORD BOOK</button><button data-tab="roster">ROSTER</button><button data-tab="players">PLAYER RECORDS</button><button data-tab="seasons">SEASONS</button><button data-tab="drafts">DRAFT HISTORY</button><button data-tab="waivers">WAIVER HISTORY</button></div></section><div id="teamTabBody"></div>`;
 app.innerHTML=teamHeader;

 const rosterSort=(rows)=>{
   const order={QB:1,RB:2,WR:3,TE:4,K:5,DEF:6};
   return [...rows].sort((a,b)=>(order[a.position]||99)-(order[b.position]||99)||String(a.player_name).localeCompare(String(b.player_name)));
 };
 const bool=v=>v===true||String(v).toLowerCase()==='true';
 const slotLabel=x=>{const raw=String(x.lineup_slot||x.position||'').toUpperCase();if(raw==='FLEX')return'FLEX';if(raw==='SUPER_FLEX'||raw==='SUPERFLEX')return'SFLX';return raw||'–'};
 const slotClass=x=>{const raw=String(x.lineup_slot||x.position||'bn').toLowerCase().replace('_','-');return `slot-${raw}`};
 const rosterGroup=(title,rows,kind)=>{
   const ordered=kind==='starters'?[...rows].sort((a,b)=>num(a.lineup_order)-num(b.lineup_order)):rosterSort(rows);
   return `<div class="sleeper-roster-section ${kind}"><div class="sleeper-roster-heading">${title}</div>${ordered.length?ordered.map(x=>`<a class="sleeper-player-row" href="#/player/${x.player_id}"><span class="sleeper-slot ${slotClass(x)}">${kind==='bench'?'BN':kind==='reserve'?'IR':kind==='taxi'?'TX':esc(slotLabel(x))}</span><span class="sleeper-player-main">${playerHeadshot(x.player_id,x.player_name)}<span class="fig-roster-player-copy"><b>${esc(x.player_name||x.player_id)}</b><small>${esc(x.position||'UNKNOWN')}</small></span></span><span class="sleeper-player-tag">${raPlayer(x.player_id)!==null?`<b class="ra-roster-val">${money(raPlayer(x.player_id))}</b>`:bool(x.is_reserve)?'IR':bool(x.is_taxi)?'TAXI':'–'}</span></a>`).join(''):'<div class="sleeper-empty">Empty</div>'}</div>`;
 };

 const renderRoster=()=>{
  let filterPosition='ALL';
  const starter=currentRoster.filter(x=>bool(x.is_starter));
  const reserve=currentRoster.filter(x=>bool(x.is_reserve));
  const taxi=currentRoster.filter(x=>bool(x.is_taxi));
  const bench=currentRoster.filter(x=>!bool(x.is_starter)&&!bool(x.is_reserve)&&!bool(x.is_taxi));
  const knownPositions=['QB','RB','WR','TE','K','DEF'];
  const rosterPositions=[...knownPositions,'OTHER'].map(pos=>({pos,count:currentRoster.filter(x=>pos==='OTHER'?!knownPositions.includes(String(x.position||'').toUpperCase()):String(x.position).toUpperCase()===pos).length})).filter(x=>x.count);
  const valued=currentRoster.map(x=>raPlayer(x.player_id)).filter(x=>x!==null&&Number.isFinite(+x));
  const starterValue=starter.map(x=>raPlayer(x.player_id)).filter(x=>x!==null&&Number.isFinite(+x)).reduce((total,v)=>total+num(v),0);
  const totalValue=valued.reduce((total,v)=>total+num(v),0);
  const summary=[
   {label:'STARTERS',value:starter.length},
   {label:'BENCH',value:bench.length},
   {label:'INJURED RESERVE',value:reserve.length},
   {label:'TAXI',value:taxi.length},
   {label:'PLAYERS VALUED',value:`${valued.length}/${currentRoster.length}`},
   {label:'STARTER VALUE',value:money(starterValue)},
   {label:'ROSTER VALUE',value:money(totalValue)}
  ];
  const picksByYear={};currentPicks.forEach(x=>(picksByYear[x.pick_season]??=[]).push(x));
  const picksHtml=Object.entries(picksByYear).sort((a,b)=>+a[0]-+b[0]).map(([year,picks])=>`<div class="fig-roster-pick-year"><h3>${year} DRAFT PICKS <span>${picks.length}</span></h3><div class="fig-roster-picks-grid">
    ${picks.map(p=>{const value=raDynastyPickValuation(p.pick_season,p.round,p.original_franchise_id);
     return `<div class="fig-roster-pick"><span>ROUND ${p.round}</span><b>${esc(displayOwnerName('',p.original_franchise_id))} ORIGINAL</b>${value.value!==null?`<strong>~${money(value.value)} VALUE</strong>`:''}</div>`}).join('')}
   </div></div>`).join('');
  const draw=()=>{
   const visible=rows=>filterPosition==='ALL'?rows:rows.filter(x=>filterPosition==='OTHER'?!knownPositions.includes(String(x.position||'').toUpperCase()):String(x.position).toUpperCase()===filterPosition);
   $('#teamTabBody').innerHTML=`<section class="fig-roster-dashboard">
    <div class="fig-roster-title"><div><span>CURRENT SLEEPER ROSTER</span><h2>${latest} TEAM ROSTER</h2></div><strong>${currentRoster.length} PLAYERS</strong></div>
    <div class="fig-roster-summary">${summary.map(m=>`<div class="fig-roster-stat"><span>${esc(m.label)}</span><strong>${esc(m.value)}</strong></div>`).join('')}</div>
    <div class="fig-roster-mix" aria-label="Roster players by position"><strong>POSITION MIX</strong>${rosterPositions.map(p=>`<span><b>${esc(p.pos)}</b> ${p.count}</span>`).join('')}</div>
    <div class="fig-roster-position"><span>FILTER PLAYERS BY POSITION</span>${pills('rosterPos',['ALL','QB','RB','WR','TE','K','DEF','OTHER'].map(pos=>({value:pos,label:pos})),filterPosition)}</div>
    <div class="fig-roster-boards">
     ${rosterGroup('STARTING LINEUP · '+visible(starter).length,visible(starter),'starters')}
     ${rosterGroup('BENCH · '+visible(bench).length,visible(bench),'bench')}
     ${rosterGroup('INJURED RESERVE · '+visible(reserve).length,visible(reserve),'reserve')}
     ${rosterGroup('TAXI SQUAD · '+visible(taxi).length,visible(taxi),'taxi')}
    </div>
    <p class="fig-roster-value-note">RosterAudit snapshot · Future picks shown separately</p>
   </section>
   <section class="fig-roster-picks-panel"><div class="fig-roster-picks-title"><h2>FUTURE DRAFT PICKS</h2><span>${currentPicks.length} PICKS</span></div>
   ${picksHtml||'<div class="empty">No undrafted future picks found.</div>'}</section>`;
   bindPills('rosterPos',v=>{filterPosition=v;draw()});
  };draw();
 };
 const renderPlayers=()=>{
   let pos='ALL',q='';
   const draw=(searchOnly=false)=>{
     const logs=(DATA.playerLog||[]).filter(x=>+x.franchise_id===id);
     const grouped={};
     logs.forEach(x=>{const pid=String(x.player_id),p=num(x.starter_points);const z=grouped[pid]??={player_id:pid,player_name:x.player_name,position:x.position,starts:0,points:0,b5:0,b20:0,b30:0,b40:0,b50:0};z.starts++;z.points+=p;if(p>=0&&p<10)z.b5++;if(p>=20&&p<30)z.b20++;if(p>=30&&p<40)z.b30++;if(p>=40&&p<50)z.b40++;if(p>=50)z.b50++});
     let players=Object.values(grouped).map(x=>({...x,pps:x.starts?x.points/x.starts:0}));
     players=players.filter(x=>playerBookMatchesPosition(x.position,pos));
     if(q)players=players.filter(x=>String(x.player_name||'').toLowerCase().includes(q));
     players.sort((a,b)=>num(b.points)-num(a.points));
     const bombCell=(x,label,key)=>`<a class="bomb-count-link" href="#/playerbomb/${x.player_id}/${encodeURIComponent(label)}/all/${encodeURIComponent('All-Time Combined')}/${id}">${num(x[key])}</a>`;
     const rows=players.map((x,i)=>({rank:i+1,player:`${playerLink(x.player_id,x.player_name)}`,pos:`<span class="pos">${x.position}</span>`,starts:x.starts,points:money(x.points),pps:money(x.pps),b5:bombCell(x,'5 BOMBS','b5'),b20:bombCell(x,'20 BOMBS','b20'),b30:bombCell(x,'30 BOMBS','b30'),b40:bombCell(x,'40 BOMBS','b40'),b50:bombCell(x,'50 BOMBS','b50'),_sort:{rank:i+1,player:x.player_name,pos:x.position,starts:x.starts,points:x.points,pps:x.pps,b5:x.b5,b20:x.b20,b30:x.b30,b40:x.b40,b50:x.b50}}));
     const tableHtml=sortableTable([{label:'#',key:'rank'},{label:'PLAYER',key:'player'},{label:'POS',key:'pos'},{label:'STARTS',key:'starts'},{label:'POINTS',key:'points'},{label:'PTS/START',key:'pps'},{label:'5 BOMBS',key:'b5'},{label:'20 BOMBS',key:'b20'},{label:'30 BOMBS',key:'b30'},{label:'40 BOMBS',key:'b40'},{label:'50 BOMBS',key:'b50'}],rows);
     // Search updates only the table. The search input stays mounted, keeping
     // keyboard focus, selection and composition text on mobile and desktop.
     const results=$('#teamPlayerResults');
     if(searchOnly&&results){results.innerHTML=tableHtml;return;}
     $('#teamTabBody').innerHTML=`<section class="section player-book-section compact-player-book team-player-book"><div class="section-head player-book-head"><h2 class="section-title">PLAYER RECORD BOOK</h2><div class="player-book-tools">${pills('teamPos',[{value:'ALL',label:'ALL'},{value:'QB',label:'QB'},{value:'RB',label:'RB'},{value:'WR',label:'WR'},{value:'TE',label:'TE'},{value:'FLEX',label:'FLEX'}],pos)}<input id="teamPlayerSearch" class="search player-record-search" placeholder="Search player…" value="${esc(q)}"></div></div><div class="player-book-scroll-tip">Scroll horizontally to see all stats <span aria-hidden="true">→</span></div><div id="teamPlayerResults">${tableHtml}</div></section>`;
     bindPills('teamPos',v=>{pos=v;draw()});
     const inp=$('#teamPlayerSearch');if(inp){inp.oninput=e=>{if(e.isComposing)return;q=e.target.value.toLowerCase();draw(true)}}
   };draw()
 };

 const renderRecords=()=>{
   const activeHtml=activeStreaks.length?activeStreaks.map(s=>`<a class="mini-record accent-streak" href="#/breakdown/streak/${encodeURIComponent(s.streak_type)}/${encodeURIComponent(s.streak_mode)}/${s.franchise_id}/${s.start_season}/${s.start_week}/${s.end_season}/${s.end_week}"><b>${esc(s.streak_type)}</b><span>${s.length} ACTIVE · VIEW GAMES →</span></a>`).join(''):'<div class="snapshot-empty">No active qualifying streaks.</div>';
   const recordHtml=teamTopRecords.length?teamTopRecords.map(r=>{const when=(r.season&&r.week)?` <small>• ${esc(r.season)} W${esc(r.week)}${r.game_type==='Playoffs'?' · PLAYOFFS':''}</small>`:'';return `<a class="mini-record accent-record" href="${r.href||`#/record/team/${encodeURIComponent(r.label)}/${encodeURIComponent(r.view)}`}"><b>${tiedRankLabel(r.rank,r.tied)} ${esc(r.label)}</b><span>${typeof r.value==='number'?money(r.value):esc(r.value)}${when}</span></a>`}).join(''):'<div class="snapshot-empty">No qualifying team records.</div>';
   const streakUnique=[];const seen=new Set();for(const s of streakTop){const k=`${s.streak_type}-${s._rank}-${s.length}`;if(!seen.has(k)){seen.add(k);streakUnique.push(s)}}
   streakUnique.sort((a,b)=>figTeamSnapshotRankCompare(a,b)||String(a.streak_type).localeCompare(String(b.streak_type))||num(b.length)-num(a.length));
   const streakHtml=streakUnique.length?streakUnique.map(s=>`<a class="mini-record accent-streak" href="#/breakdown/streak/${encodeURIComponent(s.streak_type)}/${encodeURIComponent(s.streak_mode)}/${s.franchise_id}/${s.start_season}/${s.start_week}/${s.end_season}/${s.end_week}"><b>${tiedRankLabel(s._rank,s._tied)} ${esc(s.streak_type)}</b><span>${s.length}</span></a>`).join(''):'<div class="snapshot-empty">No top-3 streak records.</div>';
   const seasonHtml=accomplishments.length?accomplishments.map(a=>`<a class="season-accomplishment" href="#/teamseason/${id}/${a.season}" aria-label="View ${esc(a.season)} season details"><span>${a.season}</span><b>${esc(a.label)}</b></a>`).join(''):'<div class="snapshot-empty">No qualifying past-season accomplishments.</div>';
   const ssHtml=seasonTopRecords.length?seasonTopRecords.map(r=>`<a class="single-season-team-record" href="#/breakdown/season/${encodeURIComponent(r.record_category)}/${id}/${r.season}"><div><span>${r.season}</span><b>${esc(r.record_category)}</b></div><strong>${tiedRankLabel(r.rank,r.tied)}</strong><em>${typeof r.value==='number'?money(r.value):esc(r.value)}</em></a>`).join(''):'<div class="snapshot-empty">No top-3 single-season records.</div>';
   $('#teamTabBody').innerHTML=`<section class="team-record-dashboard"><div class="records-dashboard-head"><div><span>FRANCHISE RECORDS</span><h2>RECORD SNAPSHOT</h2></div></div><div class="two-col-record-snapshot"><div><h3>ACTIVE STREAKS</h3><div class="mini-record-list">${activeHtml}</div><h3 class="spaced">TOP CAREER RECORDS</h3><div class="mini-record-list">${recordHtml}</div><h3 class="spaced">TOP-3 STREAK RECORDS</h3><div class="mini-record-list">${streakHtml}</div></div><div><h3>PAST SEASON ACCOMPLISHMENTS</h3><div class="season-accomplishments">${seasonHtml}</div></div></div></section><section class="team-single-season-section"><div class="section-head"><div><div class="eyebrow">HISTORICAL PEAKS</div><h2 class="section-title">SINGLE-SEASON RECORDS</h2></div><a class="section-link" href="#/singleseasons">FULL LEAGUE BOOK →</a></div><div class="single-season-team-grid">${ssHtml}</div></section>`;
 };
 const renderTeamRecordBook=()=>{
  const body=$('#teamTabBody');
  if(!body)return;
  body.innerHTML=figTeamRecordBookMarkup(id);
  const buttons=body.querySelectorAll('[data-team-book-view]');
  const panels=body.querySelectorAll('[data-team-book-section]');
  buttons.forEach(button=>{
   button.onclick=()=>{
    const mode=button.dataset.teamBookView;
    buttons.forEach(b=>{const active=b===button;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
    panels.forEach(panel=>{panel.hidden=panel.dataset.teamBookSection!==mode;});
   };
  });
 };

 const renderSeasons=()=>{
  const cards=years.map(year=>{
   const z=DATA.teamSeasonMaster.find(x=>+x.franchise_id===id&&+x.season===year)||{};
   return `<a class="fig-season-preview" href="#/teamseason/${id}/${year}">
    <div class="fig-season-preview-head"><strong>${year}</strong><span>${z.season_complete?'FINAL':'IN PROGRESS'}</span></div>
    <div class="fig-season-preview-lead"><strong>${num(z.wins)}–${num(z.losses)}</strong><span>WIN % ${pct(z.win_pct)} · FINISH #${z.regular_season_finish||'–'}</span></div>
    <div class="fig-season-preview-metrics"><div><small>POINTS FOR</small><b>${money(z.points_for)}</b></div><div><small>MAX PF</small><b>${money(z.max_pf)}</b></div><div><small>ALL-PLAY</small><b>${num(z.all_play_wins)}–${num(z.all_play_losses)}${num(z.all_play_ties)?'–'+num(z.all_play_ties):''}</b></div><div><small>HIGH WEEKS</small><b>${num(z.weekly_high_scores)}</b></div><div><small>AVG SCORE</small><b>${money(z.points_per_game)}</b></div><div><small>POINT DIFF</small><b>${num(z.point_differential)>0?'+':''}${money(z.point_differential)}</b></div></div>
    <div class="fig-season-preview-open">VIEW SEASON, OPPONENTS & GAMES →</div></a>`;
  }).join('');
  $('#teamTabBody').innerHTML=section('SEASON ARCHIVE',`<div class="fig-season-previews">${cards}</div>`);
 };

 const renderPositions=()=>{const rows=DATA.positions.filter(x=>+x.franchise_id===id).map(x=>({pos:x.position,players:x.unique_players_started,starts:x.total_starts,points:money(x.total_starter_points),pps:money(x.points_per_start),best:money(x.best_single_game),_sort:{pos:x.position,players:x.unique_players_started,starts:x.total_starts,points:x.total_starter_points,pps:x.points_per_start,best:x.best_single_game}}));$('#teamTabBody').innerHTML=section('POSITION HISTORY',sortableTable([{label:'POS',key:'pos'},{label:'PLAYERS',key:'players'},{label:'STARTS',key:'starts'},{label:'POINTS',key:'points'},{label:'PTS/START',key:'pps'},{label:'BEST',key:'best'}],rows))};

 const renderDrafts=()=>{
   $('#teamTabBody').innerHTML=figDraftFranchiseHistory(id,selectedDraftYear);
 };
 const renderWaivers=async()=>{
  const host=$('#teamTabBody');if(host)host.innerHTML='<div class="loading">Loading waiver history…</div>';
  try{
   await load(['transactions','waiverNames']);
   if(!$('#teamTabBody'))return;
   figWaiverHistoryPage(id,figWaiverHistoryModel(DATA,{
    names:OWNER_DISPLAY_BY_ID,valuesReady:raReady(),playerValue:raPlayer
   }),{el:selector=>$(selector),escape:esc,money,headshot:playerHeadshot});
  }catch(error){
   console.error(error);
   const body=$('#teamTabBody');if(body)body.innerHTML='<div class="empty">Could not load waiver history.</div>';
  }
 };
 const renderers={records:renderRecords,teamrecords:renderTeamRecordBook,roster:renderRoster,players:renderPlayers,seasons:renderSeasons,drafts:renderDrafts,waivers:renderWaivers};
 $$('#teamTabs button').forEach(b=>b.onclick=()=>{$$('#teamTabs button').forEach(x=>x.classList.remove('active'));b.classList.add('active');renderers[b.dataset.tab]()});
 const initialTab=selectedTab==='drafts'?'drafts':selectedTab==='waivers'?'waivers':selectedTab==='teamrecords'?'teamrecords':'records';
 const chosen=$('#teamTabs button[data-tab="'+initialTab+'"]');
 if(chosen){$$('#teamTabs button').forEach(x=>x.classList.toggle('active',x===chosen));}
 renderers[initialTab]();
}


async function records(){
 await load(['records','standingsCareer','playoffCareer','teamSeasonMaster','weeklyRanks','singleSeasonRecords','games','playerLog','leagueSettings']);navActive('records');
 let view=figRecordViewSelection;
 const podiumById=new Map((DATA.playoffCareer||[]).map(x=>[+x.franchise_id,x]));
 const allTime=figRecordFilter([...(DATA.standingsCareer||[])]).sort((a,b)=>num(b.win_pct)-num(a.win_pct)||num(b.wins)-num(a.wins));
 const rows=allTime.map((x,i)=>{
   const p=podiumById.get(+x.franchise_id)||{};
   const gold=num(p.championships),silver=Math.max(0,num(p.finals_appearances)-gold),bronze=num(p.third_place_finishes);
   return {rank:i+1,team:ownerLink(x.owner_name,x.franchise_id),
    gold:`<span class="fig-medal fig-gold">●</span> ${gold}`,
    silver:`<span class="fig-medal fig-silver">●</span> ${silver}`,
    bronze:`<span class="fig-medal fig-bronze">●</span> ${bronze}`,
    win:pct(x.win_pct),w:num(x.wins),l:num(x.losses),pf:money(x.points_for),
    _sort:{rank:i+1,team:displayOwnerName(x.owner_name,x.franchise_id),gold,silver,bronze,win:num(x.win_pct),w:num(x.wins),l:num(x.losses),pf:num(x.points_for)}};
 });
 const hallBoard=section('ALL-TIME STANDINGS',
   sortableTable([{label:'#',key:'rank'},{label:'TEAM',key:'team'},{label:'1ST',key:'gold'},{label:'2ND',key:'silver'},
    {label:'3RD',key:'bronze'},{label:'WIN %',key:'win'},{label:'W',key:'w'},{label:'L',key:'l'},{label:'PF',key:'pf'}],rows),
   'Official completed results · swipe to see placements and scoring');
 const completeForWatch=finalRecordSeasons();
 app.innerHTML=hero('THE HALL OF RECORDS','TEAM RECORDS','Regular-season, playoff and single-season records.')+
 hallBoard+`<section class="section"><div class="control-label">RECORD VIEW</div>${pills('recordView',[{value:'Regular Season',label:'REGULAR SEASON'},{value:'Playoffs',label:'PLAYOFFS'},{value:'Single Season',label:'SINGLE SEASON'}],view)}${figRecordToggleHtml()}<div id="recordBody" class="control-output"></div></section>`+
 figWatchSection('records',figBuildTeamRecordWatch(),figWatchLatestWeek(DATA.games,[]))+
 (DATA.teamSeasonMaster.every(x=>completeForWatch.has(String(x.season)))?'':figSingleSeasonWatchSection(figBuildSingleSeasonWatch(DATA.teamSeasonMaster.map(x=>({...x,season_complete:completeForWatch.has(String(x.season))})),DATA.singleSeasonRecords.filter(x=>!excludedSingleSeasonRecord(x)),DATA.leagueSettings,singleSeasonBombRows(),teamBombLeaderboard)));
 figWireWatch('figRecordWatch');
 figWireWatch('figSeasonRecordWatch');
 const gamesForView=()=>DATA.games.filter(g=>view==='Regular Season'?g.game_type==='Regular Season':view==='Playoffs'?g.game_type!=='Regular Season':false);
 const weeklySummary=()=>{const out={};DATA.standingsCareer.forEach(x=>out[+x.franchise_id]={id:+x.franchise_id,owner:x.owner_name,high:0,top3:0});const perf=[];gamesForView().forEach(g=>{perf.push({season:String(g.season),week:num(g.week),id:+g.franchise_1,owner:g.owner_1,score:num(g.score_1)});perf.push({season:String(g.season),week:num(g.week),id:+g.franchise_2,owner:g.owner_2,score:num(g.score_2)})});const groups={};perf.forEach(x=>(groups[`${x.season}-${x.week}`]??=[]).push(x));Object.values(groups).forEach(rows=>{rows.sort((a,b)=>b.score-a.score);rows.forEach((x,i)=>{if(i===0&&out[x.id])out[x.id].high++;if(i<3&&out[x.id])out[x.id].top3++})});return Object.values(out).filter(x=>figRecordAllowed(x.id))};


 const renderSpecialRecords=()=>{
   if(view==='Single Season')return '';
   const viewKey=encodeURIComponent(view);
   const perf=[];
   gamesForView().forEach(g=>{
     perf.push({id:+g.franchise_1,name:g.owner_1,value:num(g.score_1),season:g.season,week:g.week});
     perf.push({id:+g.franchise_2,name:g.owner_2,value:num(g.score_2),season:g.season,week:g.week});
   });
   // Regular-season Highest Scoring Week is actually an all-games leaderboard.
   const highPool=view==='Regular Season'
    ?(DATA.games||[]).flatMap(g=>[
       {id:+g.franchise_1,name:g.owner_1,value:num(g.score_1),season:g.season,week:g.week,game_type:g.game_type},
       {id:+g.franchise_2,name:g.owner_2,value:num(g.score_2),season:g.season,week:g.week,game_type:g.game_type}
     ])
    :perf;
   const high=highPool.filter(x=>figRecordAllowed(x.id)).sort((a,b)=>b.value-a.value).map(x=>({...x,display:money(x.value),note:`${x.season} W${x.week}${x.game_type==='Playoffs'?' · PLAYOFFS':''}`}));
   const low=perf.filter(x=>figRecordAllowed(x.id)).sort((a,b)=>a.value-b.value).map(x=>({...x,display:money(x.value),note:`${x.season} W${x.week}`}));
   const wins=weeklySummary();
   const highWeeks=[...wins].sort((a,b)=>b.high-a.high||b.top3-a.top3).map(x=>({id:x.id,name:x.owner,value:x.high}));
   const topThree=[...wins].sort((a,b)=>b.top3-a.top3||b.high-a.high).map(x=>({id:x.id,name:x.owner,value:x.top3}));
   const items=[
    {title:'HIGHEST SCORING WEEK',href:`#/special/teamweeks/${viewKey}`,leaders:high,badge:'SCORING RECORD',tone:'mint',allowRepeat:true,note:view==='Regular Season'?'REGULAR SEASON + PLAYOFFS':''},
    {title:'LOWEST SCORING WEEK',href:`#/special/teamweeks-low/${viewKey}`,leaders:low,badge:'SCORING RECORD',tone:'coral',allowRepeat:true}
   ];
   if(view!=='Playoffs')items.push(
    {title:'WEEKLY HIGH SCORES',href:`#/special/highscores/${viewKey}`,leaders:highWeeks,badge:'WEEKLY LEADER',tone:'blue'},
    {title:'TOP-3 WEEKLY SCORES',href:`#/special/top3/${viewKey}`,leaders:topThree,badge:'WEEKLY LEADER',tone:'gold'}
   );
   return items.map(recordPodiumCard).join('');
 };

 const renderSingleSeason=()=>{
   const completeSeasons=finalRecordSeasons();
   const data=DATA.singleSeasonRecords.filter(x=>figRecordAllowed(x.franchise_id)&&!redundantScoreAverageRecord(x)&&!excludedSingleSeasonRecord(x)&&completeSeasons.has(String(x.season))&&num(x.value)!==0&&!['games_100'].includes(String(x.metric||''))&&!/100\\+ point games/i.test(String(x.record_category||''))).concat(singleSeasonBombRows().filter(x=>figRecordAllowed(x.franchise_id)&&num(x.value)!==0));
   const categories=[...new Set(data.map(x=>x.record_category))].sort();
   return categories.map((cat,i)=>{
     const rs=data.filter(x=>x.record_category===cat).sort((a,b)=>num(a.rank)-num(b.rank)||num(b.value)-num(a.value));
     if(!rs.length)return '';
     const winner=rs[0],ties=rs.filter(x=>sameRecordValue(x.value,winner.value));
     const seasons=[...new Set(ties.map(x=>String(x.season||'')).filter(Boolean))];
     return recordPodiumCard({
       title:cat,href:`#/singleseasons/${encodeURIComponent(cat)}`,
       leaders:rs.map(x=>({id:+x.franchise_id,name:x.owner_name,value:x.value,display:money(x.value),note:String(x.season||'')})),allowRepeat:true,
       badge:'SINGLE-SEASON RECORD',tone:['mint','blue','gold','coral'][i%4],
       note:seasons.join(' · ')
     });
   }).join('');
 };
 const renderTeam=()=>{
   if(view==='Single Season')return renderSingleSeason();
   const groups={};
   figRecordFilter(cleanTeamRecordRows(view)).forEach(x=>(groups[x.category]??=[]).push(x));
   return Object.entries(groups).map(([category,rs],i)=>{
     const valid=rs.filter(x=>num(x.value)!==0).sort((a,b)=>num(a.rank)-num(b.rank)||num(b.value)-num(a.value));
     if(!valid.length)return '';
     return recordPodiumCard({
       title:category,href:`#/record/team/${encodeURIComponent(category)}/${encodeURIComponent(view)}`,
       leaders:valid.map(x=>({id:+x.franchise_id,name:x.record_holder,value:x.value,display:money(x.value)})),
       badge:'TEAM RECORD',tone:['mint','gold','blue','coral'][i%4]
     });
   }).join('');
 };
 const render=()=>{
   const output=renderSpecialRecords()+renderTeam();
   const title=view==='Single Season'?'SINGLE-SEASON RECORDS':view==='Playoffs'?'PLAYOFF RECORDS':'REGULAR-SEASON RECORDS';
   $('#recordBody').innerHTML=`<div class="fig-record-gallery-heading"><h2>${title}</h2></div><div class="fig-podium-grid fig-record-gallery">${output||'<div class="empty">No completed records found.</div>'}</div>`;
 };
 bindPills('recordView',v=>{view=v;figRecordViewSelection=v;render()});figWireRecordToggles();render();
}

async function recordDetail(kind,key,viewEnc){
 const view=decodeURIComponent(viewEnc||(kind==='team'?'Regular Season':'All-Time Combined')),decoded=decodeURIComponent(key||'');navActive('records');
 if(kind==='team'){
  const teamView=view==='All-Time Combined'?'Regular Season':view;
  await load(['records','playerLog','standingsCareer']);const source=figRecordFilter(cleanTeamRecordRows(teamView)).filter(x=>x.category===decoded).sort((a,b)=>num(b.value)-num(a.value));const valueCounts={};source.forEach(x=>valueCounts[String(x.value)]=(valueCounts[String(x.value)]||0)+1);let prevVal=null,compRank=0;const rows=source.map((x,i)=>{if(prevVal===null||!sameRecordValue(x.value,prevVal))compRank=i+1;prevVal=x.value;const tied=valueCounts[String(x.value)]>1;const href=x.franchise_id?`#/breakdown/teamrecord/${encodeURIComponent(decoded)}/${encodeURIComponent(teamView)}/${x.franchise_id}`:null;return{rank:tiedRankLabel(compRank,tied),holder:x.franchise_id?ownerLink(x.record_holder,x.franchise_id,href):esc(x.record_holder),value:typeof x.value==='number'?money(x.value):esc(x.value),season:x.season||'CAREER',_href:href,_sort:{rank:compRank,holder:x.record_holder,value:x.value,season:x.season||0}}});
  app.innerHTML=hero('RECORD HISTORY',esc(decoded),`${esc(teamView)} • the complete leaderboard, not just the podium.`)+figRecordToggleHtml()+section('FULL HISTORY',sortableTable([{label:'#',key:'rank'},{label:'HOLDER',key:'holder'},{label:'VALUE',key:'value'},{label:'SEASON',key:'season'}],rows));figWireRecordToggles();return;
 }
 if(kind==='player'){
  await load(['playerCareers']);const metric=decoded;const labels={total_points:'CAREER POINTS',average_points:'POINTS PER START',highest_score:'BEST GAME',starts:'STARTS',games_20:'20+ POINT GAMES',games_30:'30+ POINT GAMES',games_40:'40+ POINT GAMES',games_50:'50+ POINT GAMES',games_60:'60+ POINT GAMES'};let data=DATA.playerCareers.filter(x=>x.scoring_view===view);data.sort((a,b)=>num(b[metric])-num(a[metric])||b.total_points-a.total_points);const rows=data.map((x,i)=>({rank:i+1,player:`${playerLink(x.player_id,x.full_name)}`,pos:`<span class="pos">${x.position}</span>`,value:metric==='average_points'||metric==='highest_score'||metric==='total_points'?money(x[metric]):x[metric],starts:x.starts,_sort:{rank:i+1,player:x.full_name,pos:x.position,value:x[metric],starts:x.starts}}));
  app.innerHTML=hero('PLAYER RECORD HISTORY',labels[metric]||humanMetric(metric),`${esc(view)} • every qualifying player ranked so you can see exactly how close everyone is.`)+section('FULL HISTORY',sortableTable([{label:'#',key:'rank'},{label:'PLAYER',key:'player'},{label:'POS',key:'pos'},{label:'VALUE',key:'value'},{label:'STARTS',key:'starts'}],rows));return;
 }
}


function figActiveStreakOrder(rows,type='all',sort='longest'){
 const matches=rows.filter(x=>type==='all'||String(x.streak_type)===type);
 return matches.sort((a,b)=>{
  const lengthDifference=num(b.length)-num(a.length);
  const typeDifference=String(a.streak_type).localeCompare(String(b.streak_type));
  const primary=sort==='type'?typeDifference:sort==='shortest'?-lengthDifference:lengthDifference;
  return primary||(sort==='type'?lengthDifference:typeDifference)||
   Number(a.franchise_id)-Number(b.franchise_id);
 });
}

async function streaks(){
 await load(['websiteStreaks','games']);navActive('streaks');
 const career=DATA.websiteStreaks.filter(x=>figRecordAllowed(x.franchise_id)&&String(x.streak_mode)==='Career Games'&&num(x.length)>=2&&!['100+ Points','180+ Points','190+ Points'].includes(String(x.streak_type)));
 const active=career.filter(x=>x.active===true||String(x.active).toLowerCase()==='true');
 const types=[...new Set(career.map(x=>x.streak_type))].sort();
 const activeKinds=[...new Set(active.map(x=>String(x.streak_type)))].sort((a,b)=>a.localeCompare(b));
 const latestActive=active.reduce((best,x)=>{
  const order=num(x.end_season)*100+num(x.end_week);
  return !best||order>best.order?{order,label:String(x.end_season)+' W'+x.end_week}:best;
 },null);
 const activeBoard=active.length?
  '<div class="fig-active-streak-board">'+
   '<div class="fig-active-streak-tools">'+
    '<div class="fig-active-streak-intro"><strong>'+active.length+' ONGOING RUNS</strong>'+
     '<span>Through '+esc(latestActive.label)+' · Select a row to view every game</span></div>'+
    '<div class="fig-active-streak-filters">'+
     '<label>STREAK TYPE<select id="figActiveStreakType" aria-label="Filter active streaks by type">'+
      '<option value="all">All types</option>'+activeKinds.map(type=>
       '<option value="'+esc(type)+'">'+esc(type)+'</option>').join('')+'</select></label>'+
     '<label>SORT<select id="figActiveStreakSort" aria-label="Sort active streaks">'+
      '<option value="longest">Longest first</option>'+
      '<option value="shortest">Shortest first</option>'+
      '<option value="type">Streak type</option></select></label>'+
    '</div></div>'+
   '<div class="fig-active-streak-column-head" aria-hidden="true">'+
    '<span>#</span><span>TEAM</span><span>STREAK</span><span>WEEKS</span><span>SINCE</span><span></span></div>'+
   '<div id="figActiveStreakList" class="fig-active-streak-list"></div>'+
   '<div class="fig-active-streak-footer"><span id="figActiveStreakCount" aria-live="polite"></span>'+
    '<button type="button" id="figActiveStreakMore" class="fig-active-streak-more" hidden></button></div>'+
  '</div>':'<div class="empty">No active qualifying streaks.</div>';
 const orderedTypes=[...types].sort((a,b)=>{
   const priority=t=>t==='Winning'?0:t==='Losing'?1:t==='Weekly High Score'?2:t==='Top-3 Scoring Weeks'?3:t==='Above Median'?4:t==='Below Median'?5:6;
   return priority(a)-priority(b)||a.localeCompare(b);
 });
 const topCards=orderedTypes.map((type,i)=>{
   // Match the Full History leaderboard: rank individual streak runs, not
   // only each franchise's personal best. Each tied winning manager still
   // appears just once in the portrait mosaic.
   const ranked=career.filter(x=>x.streak_type===type)
     .sort((a,b)=>num(b.length)-num(a.length)||num(b.total_points)-num(a.total_points));
   return recordPodiumCard({
     title:type==='Winning'?'WINNING STREAK':type==='Losing'?'LOSING STREAK':type==='Weekly High Score'?'WEEKLY HIGH-SCORE STREAK':type==='Top-3 Scoring Weeks'?'TOP-3 SCORING STREAK':type==='Above Median'?'ABOVE-MEDIAN STREAK':type==='Below Median'?'BELOW-MEDIAN STREAK':type.toUpperCase(),
     badge:'STREAK RECORD',tone:['mint','coral','blue','gold'][i%4],
     href:`#/streak/${encodeURIComponent(type)}/Career%20Games`,
     leaders:ranked.map(x=>({id:+x.franchise_id,name:x.owner,value:num(x.length)})),
     allowRepeat:true,summarizeTiedRivals:true
   });
 }).join('');
 app.innerHTML=hero('STREAK ARCHIVE','STREAKS','Active runs and the league records that actually matter.')+figRecordToggleHtml()+
 section('ACTIVE STREAKS',activeBoard)+
 section('ALL-TIME STREAK RECORDS',`<div class="fig-podium-grid fig-streak-gallery">${topCards}</div>`,'')+
 figWatchSection('streaks',figBuildStreakRecordWatch(DATA.websiteStreaks),figWatchLatestWeek(DATA.games,DATA.websiteStreaks));
 figWireWatch('figStreakWatch');
 figWireRecordToggles();
 if(active.length){
  const typeControl=$('#figActiveStreakType'),sortControl=$('#figActiveStreakSort');
  const list=$('#figActiveStreakList'),count=$('#figActiveStreakCount'),more=$('#figActiveStreakMore');
  let expanded=false;
  const renderActive=()=>{
   const matching=figActiveStreakOrder(active,typeControl.value,sortControl.value);
   const shown=expanded?matching:matching.slice(0,8);
   list.innerHTML=shown.map((x,i)=>{
    const name=displayOwnerName(x.owner,x.franchise_id);
    const href='#/breakdown/streak/'+encodeURIComponent(x.streak_type)+'/'+
     encodeURIComponent(x.streak_mode)+'/'+x.franchise_id+'/'+
     x.start_season+'/'+x.start_week+'/'+x.end_season+'/'+x.end_week;
    return '<a class="fig-active-streak-row" href="'+esc(href)+'" aria-label="'+
     esc(name+' · '+x.streak_type+' · '+x.length+' consecutive weeks · view games')+'">'+
     '<span class="fig-active-streak-number">'+(i+1)+'</span>'+
     '<span class="fig-active-streak-team">'+ownerAvatar(x.franchise_id,'fig-active-streak-avatar')+
      '<strong>'+esc(name)+'</strong></span>'+
     '<span class="fig-active-streak-kind">'+esc(x.streak_type)+'</span>'+
     '<span class="fig-active-streak-length"><strong>'+num(x.length)+'</strong><small>WKS</small></span>'+
     '<span class="fig-active-streak-since"><small>SINCE</small><strong>'+
      esc(x.start_season)+' W'+esc(x.start_week)+'</strong></span>'+
     '<span class="fig-active-streak-arrow" aria-hidden="true">›</span></a>';
   }).join('')||'<div class="fig-active-streak-empty">No active streaks of this type.</div>';
   count.textContent='Showing '+shown.length+' of '+matching.length+' active streaks';
   more.hidden=matching.length<=8;
   more.textContent=expanded?'SHOW TOP 8':'SHOW ALL '+matching.length;
   more.setAttribute('aria-expanded',String(expanded));
  };
  typeControl.onchange=()=>{expanded=false;renderActive();};
  sortControl.onchange=()=>{expanded=false;renderActive();};
  more.onclick=()=>{expanded=!expanded;renderActive();};
  renderActive();
 }

}


async function streakDetail(typeEnc,modeEnc){
 await load(['websiteStreaks']);navActive('streaks');
 const type=decodeURIComponent(typeEnc||''),smode=decodeURIComponent(modeEnc||'Career Games');
 const data=DATA.websiteStreaks.filter(x=>figRecordAllowed(x.franchise_id)&&x.streak_type===type&&x.streak_mode===smode&&num(x.length)>=2&&!['100+ Points','180+ Points','190+ Points'].includes(x.streak_type)).sort((a,b)=>num(b.length)-num(a.length)||num(b.total_points)-num(a.total_points));
 const lengthCounts={};data.forEach(x=>lengthCounts[String(num(x.length))]=(lengthCounts[String(num(x.length))]||0)+1);let prevLength=null,compRank=0;const rows=data.map((x,i)=>{const len=num(x.length);if(prevLength===null||len!==prevLength)compRank=i+1;prevLength=len;const tied=lengthCounts[String(len)]>1;const href=`#/breakdown/streak/${encodeURIComponent(type)}/${encodeURIComponent(smode)}/${x.franchise_id}/${x.start_season}/${x.start_week}/${x.end_season}/${x.end_week}`;return{rank:tiedRankLabel(compRank,tied),owner:ownerLink(x.owner,x.franchise_id,href),length:x.length,start:`${x.start_season} W${x.start_week}`,end:`${x.end_season} W${x.end_week}`,points:money(x.total_points),avg:money(x.average_points),status:(x.active===true||String(x.active).toLowerCase()==='true')?'ACTIVE':'Ended',_href:href,_sort:{rank:compRank,owner:displayOwnerName(x.owner,x.franchise_id),length:x.length,start:num(x.start_season)*100+num(x.start_week),end:num(x.end_season)*100+num(x.end_week),points:x.total_points,avg:x.average_points,status:(x.active===true||String(x.active).toLowerCase()==='true')?1:0}}});
 app.innerHTML=hero('STREAK HISTORY',esc(type),`${esc(smode)} • complete historical leaderboard.`)+figRecordToggleHtml()+section('FULL HISTORY',sortableTable([{label:'#',key:'rank'},{label:'TEAM',key:'owner'},{label:'LENGTH',key:'length'},{label:'START',key:'start'},{label:'END',key:'end'},{label:'POINTS',key:'points'},{label:'AVG',key:'avg'},{label:'STATUS',key:'status'}],rows));figWireRecordToggles();
}

// An NFL player's trades are transaction-scoped and keyed by Sleeper player_id.
// Use only Received assets to avoid counting each trade twice (Sent + Received).
function playerTradeEntries(playerId,tradeAssets,trades,tradeSides){
 const txById=new Map((trades||[]).map(t=>[String(t.transaction_id),t]));
 const sidesByTx=new Map(),sentByTx=new Map();
 for(const side of tradeSides||[]){
  const key=String(side.transaction_id);
  if(!sidesByTx.has(key))sidesByTx.set(key,[]);
  sidesByTx.get(key).push(side);
 }
 for(const asset of tradeAssets||[]){
  if(asset.asset_type!=='Player'||String(asset.player_id)!==String(playerId)||asset.asset_direction!=='Sent')continue;
  sentByTx.set(String(asset.transaction_id),asset);
 }
 return (tradeAssets||[]).filter(x=>x.asset_type==='Player'&&String(x.player_id)===String(playerId)&&x.asset_direction==='Received')
  .map(received=>{
   const key=String(received.transaction_id),sent=sentByTx.get(key),trade=txById.get(key);
   return {key,received,sent,trade:trade||received,sides:sidesByTx.get(key)||[]};
  })
  .sort((a,b)=>+b.trade.season-+a.trade.season||+b.trade.week-+a.trade.week||b.key.localeCompare(a.key));
}
function playerTradeHistory(playerId){
 const timeline=playerTradeEntries(playerId,DATA.tradeAssets,DATA.trades,DATA.tradeSides);
 if(!timeline.length)return section('TRADE HISTORY',
  '<div class="fig-player-trades-empty">No trades involving this player are recorded in the league archive.</div>',
  'Completed league trades');
 const cards=timeline.map(({key,received,sent,trade,sides})=>{
  const fromId=+(sent?.franchise_id??received.counterparty_franchise_id);
  const toId=+received.franchise_id;
  const fromName=sent?.owner_name||'Previous team',toName=received.owner_name;
  const participants=sides.length||num(trade.franchises_involved);
  const packageRows=sides.map(s=>{
   const items=parseMaybeJSON(s.assets_received);
   return `<div class="fig-player-trade-package">
     <div class="fig-player-trade-package-owner">${ownerLink(s.owner_name,s.franchise_id)} <span>RECEIVED</span></div>
     <ul class="fig-player-trade-assets">${items.map(asset=>`<li>${esc(asset)}</li>`).join('')||'<li>No assets listed</li>'}</ul>
    </div>`;
  }).join('');
  return `<article class="fig-player-trade-card">
    <div class="fig-player-trade-top"><span>${esc(trade.season)} <b>WEEK ${esc(trade.week)}</b></span><span>${participants}-TEAM TRADE</span></div>
    <div class="fig-player-trade-transfer">
     <div class="fig-player-trade-direction"><small>TRADED FROM</small>${ownerLink(fromName,fromId)}</div>
     <span class="fig-player-trade-arrow" aria-hidden="true">→</span>
     <div class="fig-player-trade-direction"><small>TRADED TO</small>${ownerLink(toName,toId)}</div>
    </div>
    <details class="fig-player-trade-details"><summary>SEE FULL TRADE PACKAGE <span aria-hidden="true">⌄</span></summary>
      <div class="fig-player-trade-packages">${packageRows||'<p>Transaction assets unavailable.</p>'}</div>
    </details>
   </article>`;
 }).join('');
 return section('TRADE HISTORY',
  `<div class="fig-player-trade-heading"><b>${timeline.length} ${timeline.length===1?'TRADE':'TRADES'} RECORDED</b><a href="#/trades">FULL TRADE ARCHIVE →</a></div>
    <div class="fig-player-trade-grid">${cards}</div>`,
  'Player movements and what every manager received in each trade');
}

async function player(id){
 await load(['playerCareers','playerSeasons','franchiseCareer','playerLog','tradeAssets','trades','tradeSides','games']);navActive('players');const c=DATA.playerCareers.find(x=>String(x.player_id)===String(id)&&x.scoring_view==='All-Time Combined');if(!c){app.innerHTML='<div class="empty">Player not found.</div>';return}const seasons=DATA.playerSeasons.filter(x=>String(x.player_id)===String(id)&&x.scoring_view==='All-Time Combined').sort((a,b)=>+b.season-+a.season),fr=DATA.franchiseCareer.filter(x=>String(x.player_id)===String(id)).sort((a,b)=>b.total_starter_points-a.total_starter_points),logs=DATA.playerLog.filter(x=>String(x.player_id)===String(id));
 const exactBombs=(rows)=>{const b={b5:0,b20:0,b30:0,b40:0,b50:0};rows.forEach(r=>{const p=num(r.starter_points);if(p>=0&&p<10)b.b5++;if(p>=20&&p<30)b.b20++;if(p>=30&&p<40)b.b30++;if(p>=40&&p<50)b.b40++;if(p>=50)b.b50++});return b};
 const careerBombs=exactBombs(logs);
 const tradeCount=playerTradeEntries(c.player_id,DATA.tradeAssets,DATA.trades,DATA.tradeSides).length;
 app.innerHTML=hero('PLAYER ARCHIVE',esc(c.full_name),`${c.position} • ${c.starts} official starts • ${c.fantasy_franchises} fantasy franchise${c.fantasy_franchises===1?'':'s'} • ${tradeCount} recorded trade${tradeCount===1?'':'s'}`,[{value:money(c.total_points),label:'CAREER POINTS'},{value:money(c.average_points),label:'PTS / START'},{value:money(c.highest_score),label:'BEST GAME'},{value:careerBombs.b30,label:'30 BOMBS'}]).replace('class="hero"','class="hero fig-player-profile-hero"').replace('</h1>',`</h1>${playerHeadshot(c.player_id,c.full_name,'fig-nfl-photo-large')}`);
 const frows=fr.map(x=>{const b=exactBombs(logs.filter(r=>+r.franchise_id===+x.franchise_id));return{team:ownerLink(x.owner_name,x.franchise_id),starts:x.starts,points:money(x.total_starter_points),pps:money(x.points_per_start),best:money(x.best_game),g5:b.b5,g20:b.b20,g30:b.b30,g40:b.b40,g50:b.b50,_sort:{team:displayOwnerName(x.owner_name,x.franchise_id),starts:x.starts,points:x.total_starter_points,pps:x.points_per_start,best:x.best_game,g5:b.b5,g20:b.b20,g30:b.b30,g40:b.b40,g50:b.b50}}});
 const srows=seasons.map(x=>({year:x.season,starts:x.starts,points:money(x.total_points),pps:money(x.average_points),best:money(x.highest_score),teams:x.fantasy_franchises,_sort:{year:x.season,starts:x.starts,points:x.total_points,pps:x.average_points,best:x.highest_score,teams:x.fantasy_franchises}}));
 const grows=logs.sort((a,b)=>+b.season-+a.season||+b.week-+a.week).map(x=>({year:x.season,week:x.week,type:x.game_type,team:ownerLink(x.owner_name,x.franchise_id),points:money(x.starter_points),open:figArchivedGameLink(x.season,x.week,x.franchise_id),_href:(()=>{const game=figArchivedGameForPlayerWeek(x.season,x.week,x.franchise_id);return game?`#/game/${game.season}/${game.week}/${game.matchup_id}`:null})(),_sort:{year:x.season,week:x.week,recency:num(x.season)*100+num(x.week),type:x.game_type,team:displayOwnerName(x.owner_name,x.franchise_id),points:x.starter_points}}));
 app.innerHTML+=playerTradeHistory(c.player_id)+section('FRANCHISE HISTORY',sortableTable([{label:'TEAM',key:'team'},{label:'STARTS',key:'starts'},{label:'POINTS',key:'points'},{label:'PTS/START',key:'pps'},{label:'BEST',key:'best'},{label:'5 BOMBS',key:'g5'},{label:'20 BOMBS',key:'g20'},{label:'30 BOMBS',key:'g30'},{label:'40 BOMBS',key:'g40'},{label:'50 BOMBS',key:'g50'}],frows))+section('SEASON HISTORY',sortableTable([{label:'YEAR',key:'year'},{label:'STARTS',key:'starts'},{label:'POINTS',key:'points'},{label:'PTS/START',key:'pps'},{label:'BEST',key:'best'},{label:'TEAMS',key:'teams'}],srows))+section('START-BY-START LOG',`<div class="fig-player-start-sort"><label for="figPlayerStartSort">SORT STARTS BY</label><select id="figPlayerStartSort" aria-label="Sort start-by-start log"><option value="recency">MOST RECENT</option><option value="oldest">OLDEST FIRST</option><option value="highpoints">HIGHEST POINTS</option><option value="lowpoints">LOWEST POINTS</option><option value="" disabled>TABLE COLUMN SORT</option></select></div>`+sortableTable([{label:'YEAR',key:'year'},{label:'WEEK',key:'week'},{label:'TYPE',key:'type'},{label:'TEAM',key:'team'},{label:'POINTS',key:'points'},{label:'',key:'open'}],grows));
 // Desktop sort dropdown. Mobile uses the main mobile leaderboard sort selector.
 setTimeout(()=>{
  const sorter=$('#figPlayerStartSort'),table=sorter?.closest('section')?.querySelector('table.sortable');
  if(!sorter||!table)return;
  const body=table.tBodies[0];
  sorter.addEventListener('change',()=>{
   const order=sorter.value;
   const rows=[...body.rows];
   rows.sort((a,b)=>{
    const av=JSON.parse(a.dataset.row||'{}'),bv=JSON.parse(b.dataset.row||'{}');
    return order==='oldest'?num(av.recency)-num(bv.recency):
     order==='highpoints'?num(bv.points)-num(av.points):
     order==='lowpoints'?num(av.points)-num(bv.points):
     num(bv.recency)-num(av.recency);
   });
   rows.forEach(row=>body.appendChild(row));
  });
  table.querySelectorAll('thead th').forEach(th=>th.addEventListener('click',()=>{sorter.value='';}));
 },0);
}

async function players(){
 await load(['playerLog']);navActive('players');
 let season='all',view='All-Time Combined',playerPos='ALL',playerQ='';
 const years=[...new Set(DATA.playerLog.map(x=>String(x.season)))].sort((a,b)=>+b-+a);
 const topPlayerWeeks=[...DATA.playerLog].sort((a,b)=>num(b.starter_points)-num(a.starter_points)).slice(0,5);
 app.innerHTML=hero('PLAYER ARCHIVE','PLAYER RECORDS','Every official starter performance in league history. Filter by season, position or game type, search anybody, and sort every column.')+`<a class="player-week-feature" href="#/playerweeks"><div><span>PLAYER RECORD</span><h3>HIGHEST SCORING PLAYER WEEKS</h3></div><div class="player-week-feature-list">${topPlayerWeeks.map((x,i)=>`<b>${playerHeadshot(x.player_id,x.player_name)}<span class="fig-feature-player-name">${i+1}. ${esc(x.player_name)}</span><span class="fig-feature-player-points">${money(x.starter_points)}</span></b>`).join('')}</div></a><section class="section"><div class="control-label">SEASON</div>${pills('playerSeason',[{value:'all',label:'ALL-TIME'},...years.map(y=>({value:y,label:y}))],season)}<div class="control-label spaced">SCORING VIEW</div>${pills('playerView',[{value:'All-Time Combined',label:'ALL GAMES'},{value:'Regular Season',label:'REGULAR SEASON'},{value:'Playoffs',label:'PLAYOFFS'}],view)}<div id="playerRecordBody" class="control-output"></div></section>`;
 const aggregate=()=>{
  let logs=DATA.playerLog.filter(x=>season==='all'||String(x.season)===String(season));
  if(view==='Regular Season')logs=logs.filter(x=>x.game_type==='Regular Season');
  else if(view==='Playoffs')logs=logs.filter(x=>x.game_type==='Postseason'||x.game_type==='Playoffs');
  const g={};
  logs.forEach(x=>{
   const id=String(x.player_id),p=num(x.starter_points);
   const z=g[id]??={player_id:id,full_name:x.player_name,position:x.position,starts:0,total_points:0,highest_score:-Infinity,b5:0,b20:0,b30:0,b40:0,b50:0};
   z.starts++;z.total_points+=p;z.highest_score=Math.max(z.highest_score,p);
   if(p>=0&&p<10)z.b5++;
   if(p>=20&&p<30)z.b20++;
   
   if(p>=30&&p<40)z.b30++;
   if(p>=40&&p<50)z.b40++;
   if(p>=50)z.b50++;
  });
  return Object.values(g).map(x=>({...x,average_points:x.starts?x.total_points/x.starts:0}));
 };
 const render=(searchOnly=false)=>{
  let pc=aggregate();
  pc=pc.filter(x=>playerBookMatchesPosition(x.position,playerPos));
  if(playerQ)pc=pc.filter(x=>String(x.full_name||'').toLowerCase().includes(playerQ));
  const posItems=[{value:'ALL',label:'ALL'},...['QB','RB','WR','TE','FLEX'].map(p=>({value:p,label:p}))];
  const bombDefs=[{key:'b5',label:'5 BOMBS'},{key:'b20',label:'20 BOMBS'},{key:'b30',label:'30 BOMBS'},{key:'b40',label:'40 BOMBS'},{key:'b50',label:'50 BOMBS'}];
  const thresholdCards=bombDefs.map(d=>{const top=[...pc].sort((a,b)=>num(b[d.key])-num(a[d.key])||num(b.total_points)-num(a.total_points)).slice(0,8);return `<div class="threshold-panel"><a class="threshold-title threshold-title-link" href="#/playerbombrank/${encodeURIComponent(d.label)}/${encodeURIComponent(season)}/${encodeURIComponent(view)}">${d.label}</a>${top.map((x,i)=>`<a href="#/playerbomb/${x.player_id}/${encodeURIComponent(d.label)}/${encodeURIComponent(season)}/${encodeURIComponent(view)}/all" class="threshold-row"><span class="fig-threshold-player">${playerHeadshot(x.player_id,x.full_name)}<span>${i+1}. ${esc(x.full_name)}</span></span><strong>${num(x[d.key])}</strong></a>`).join('')}</div>`}).join('');
  const sorted=[...pc].sort((a,b)=>num(b.total_points)-num(a.total_points));
  const bombCell=(x,label,key)=>`<a class="bomb-count-link" href="#/playerbomb/${x.player_id}/${encodeURIComponent(label)}/${encodeURIComponent(season)}/${encodeURIComponent(view)}/all">${num(x[key])}</a>`;
  const rows=sorted.map((x,i)=>({rank:i+1,player:`${playerLink(x.player_id,x.full_name)}`,pos:`<span class="pos">${x.position}</span>`,starts:x.starts,points:money(x.total_points),pps:money(x.average_points),b5:bombCell(x,'5 BOMBS','b5'),b20:bombCell(x,'20 BOMBS','b20'),b30:bombCell(x,'30 BOMBS','b30'),b40:bombCell(x,'40 BOMBS','b40'),b50:bombCell(x,'50 BOMBS','b50'),_sort:{rank:i+1,player:x.full_name,pos:x.position,starts:x.starts,points:x.total_points,pps:x.average_points,b5:x.b5,b20:x.b20,b30:x.b30,b40:x.b40,b50:x.b50}}));
  const bookTitle=season==='all'?'COMPLETE PLAYER RECORD BOOK':`${season} PLAYER RECORD BOOK`;
  const tableHtml=sortableTable([{label:'#',key:'rank'},{label:'PLAYER',key:'player'},{label:'POS',key:'pos'},{label:'STARTS',key:'starts'},{label:'POINTS',key:'points'},{label:'PTS/START',key:'pps'},{label:'5 BOMBS',key:'b5'},{label:'20 BOMBS',key:'b20'},{label:'30 BOMBS',key:'b30'},{label:'40 BOMBS',key:'b40'},{label:'50 BOMBS',key:'b50'}],rows);
  const results=$('#playerRecordResults');
  if(searchOnly&&results){results.innerHTML=tableHtml;return;}
  $('#playerRecordBody').innerHTML=`<div class="threshold-grid">${thresholdCards}</div><section class="section player-book-section compact-player-book"><div class="section-head player-book-head"><h2 class="section-title">${bookTitle}</h2><div class="player-book-tools"><div>${pills('playerPos',posItems,playerPos)}</div><input id="playerRecordSearch" class="search player-record-search" placeholder="Search player…" value="${esc(playerQ)}"></div></div><div class="player-book-scroll-tip">Scroll horizontally to see all stats <span aria-hidden="true">→</span></div><div id="playerRecordResults">${tableHtml}</div></section>`;
  bindPills('playerPos',v=>{playerPos=v;render()});
  const q=$('#playerRecordSearch');if(q){q.oninput=e=>{if(e.isComposing)return;playerQ=e.target.value.toLowerCase();render(true)}};
 };
 bindPills('playerSeason',v=>{season=v;render()});bindPills('playerView',v=>{view=v;render()});render();
}


async function playerBombLeaderboard(bombEnc,seasonEnc,viewEnc){
 await load(['playerLog','standingsCareer']);navActive('players');
 const bomb=decodeURIComponent(bombEnc||'');
 const season=decodeURIComponent(seasonEnc||'all');
 const view=decodeURIComponent(viewEnc||'All-Time Combined');
 let logs=(DATA.playerLog||[]).filter(x=>bombMatch(bomb,x.starter_points));
 if(season!=='all')logs=logs.filter(x=>String(x.season)===String(season));
 if(view==='Regular Season')logs=logs.filter(x=>x.game_type==='Regular Season');
 else if(view==='Playoffs')logs=logs.filter(x=>x.game_type==='Postseason'||x.game_type==='Playoffs'||x.game_type!=='Regular Season');
 const g={};
 logs.forEach(x=>{
  const id=String(x.player_id);
  const z=g[id]??={player_id:id,player_name:x.player_name,position:x.position,count:0,points:0};
  z.count++;z.points+=num(x.starter_points);
 });
 const ranked=Object.values(g).sort((a,b)=>b.count-a.count||b.points-a.points||String(a.player_name).localeCompare(String(b.player_name)));
 let prev=null,rank=0;
 const rows=ranked.map((x,i)=>{if(prev===null||x.count!==prev)rank=i+1;const tied=(ranked.filter(y=>y.count===x.count).length>1);prev=x.count;return {rank:`${tied?'T':''}${rank}`,player:`<a class="fig-player-person" href="#/playerbomb/${x.player_id}/${encodeURIComponent(bomb)}/${encodeURIComponent(season)}/${encodeURIComponent(view)}/all">${playerHeadshot(x.player_id,x.player_name)}<span class="fig-player-person-name">${esc(x.player_name)}</span></a>`,pos:`<span class="pos">${esc(x.position||'')}</span>`,count:x.count,points:money(x.points),_sort:{rank,player:x.player_name,pos:x.position||'',count:x.count,points:x.points},_href:`#/playerbomb/${x.player_id}/${encodeURIComponent(bomb)}/${encodeURIComponent(season)}/${encodeURIComponent(view)}/all`}});
 const subtitle=[season==='all'?'All seasons':season,view==='All-Time Combined'?'All games':view].join(' • ');
 app.innerHTML=`<section class="hero"><div class="eyebrow">PLAYER BOMB LEADERBOARD</div><h1>${esc(bomb)}</h1><p>${esc(subtitle)}</p></section>${section('FULL LEADERBOARD',sortableTable([{label:'#',key:'rank'},{label:'PLAYER',key:'player'},{label:'POS',key:'pos'},{label:'BOMBS',key:'count'},{label:'POINTS IN BOMBS',key:'points'}],rows))}`;
}

async function playerBombBreakdown(playerId,bombEnc,seasonEnc,viewEnc,franchiseEnc){
 await load(['playerLog','standingsCareer','games']);navActive('players');
 const bomb=decodeURIComponent(bombEnc||''),season=decodeURIComponent(seasonEnc||'all');
 const view=decodeURIComponent(viewEnc||'All-Time Combined'),franchise=decodeURIComponent(franchiseEnc||'all');
 let logs=(DATA.playerLog||[]).filter(x=>String(x.player_id)===String(playerId)&&bombMatch(bomb,x.starter_points));
 if(season!=='all')logs=logs.filter(x=>String(x.season)===String(season));
 if(view==='Regular Season')logs=logs.filter(x=>x.game_type==='Regular Season');
 else if(view==='Playoffs')logs=logs.filter(x=>x.game_type!=='Regular Season');
 if(franchise!=='all')logs=logs.filter(x=>+x.franchise_id===+franchise);
 logs.sort((a,b)=>num(b.season)-num(a.season)||num(b.week)-num(a.week)||num(b.starter_points)-num(a.starter_points));
 const playerName=logs[0]?.player_name||((DATA.playerLog||[]).find(x=>String(x.player_id)===String(playerId))?.player_name)||'Player';
 const context=[];if(season!=='all')context.push(season);if(view!=='All-Time Combined')context.push(view);
 if(franchise!=='all')context.push(displayOwnerName('',franchise));
 const cards=logs.map((x,i)=>{
  const game=figArchivedGameForPlayerWeek(x.season,x.week,x.franchise_id);
  const tag=game?'a':'article',href=game?` href="#/game/${game.season}/${game.week}/${game.matchup_id}"`:'';
  return `<${tag} class="fig-bomb-entry${game?' fig-bomb-game-link':''}"${href}>
   <span class="fig-bomb-rank" aria-label="Performance ${i+1} of ${logs.length}">${String(i+1).padStart(2,'0')}</span>
   <div class="fig-bomb-owner">${ownerAvatar(x.franchise_id,'fig-bomb-avatar')}<div>
    <b>${esc(displayOwnerName(x.owner_name,x.franchise_id))}</b>
    <span>${esc(x.season)} · WEEK ${esc(x.week)} · ${x.game_type==='Regular Season'?'REGULAR SEASON':'POSTSEASON'}</span>
   </div></div>
   <div class="fig-bomb-points"><strong>${money(x.starter_points)}</strong><small>POINTS · ${esc(x.position)}</small></div>
  ${game?'<span class="fig-bomb-view">VIEW MATCHUP →</span>':''}
  </${tag}>`}).join('');
 app.innerHTML=hero('PLAYER BOMB BREAKDOWN',`${esc(playerName)} • ${esc(bomb)}`,`${context.length?context.join(' • ')+' • ':''}${logs.length} qualifying started performances.`)+
  section('EVERY BOMB',`<div class="fig-bomb-list">${cards||'<div class="empty">No qualifying performances.</div>'}</div>`,'');
}

function h2hAllPlayPair(games,a,b) {
 // H2H-only all-play: regular-season comparisons plus playoff weeks
 // ONLY when both teams have a completed playoff matchup. Global all-play unchanged.
 const weeks=new Map();
 for(const g of games||[]){
  if(g.game_type!=='Regular Season'&&g.game_type!=='Playoffs')continue;
  const key=`${g.season}:${g.week}:${g.game_type}`;
  if(!weeks.has(key))weeks.set(key,{season:+g.season,week:+g.week,phase:g.game_type,teams:new Map()});
  const w=weeks.get(key);
  w.teams.set(+g.franchise_1,num(g.score_1));
  w.teams.set(+g.franchise_2,num(g.score_2));
 }
 return [...weeks.values()].filter(w=>w.teams.has(+a)&&w.teams.has(+b))
  .map(w=>{
   const as=w.teams.get(+a),bs=w.teams.get(+b);
   const diff=Math.round((as-bs)*100);
   return {season:w.season,week:w.week,phase:w.phase,a:as,b:bs,result:diff>0?'W':diff<0?'L':'T',margin:Math.abs(diff)/100};
  }).sort((x,y)=>y.season-x.season||y.week-x.week);
}

function h2hRecord(rows){
 const wins=rows.filter(x=>x.result==='W').length;
 const losses=rows.filter(x=>x.result==='L').length;
 const ties=rows.length-wins-losses;
 return {wins,losses,ties,games:rows.length,pct:rows.length?100*(wins+ties/2)/rows.length:0};
}

function h2hRecordText(r){return `${r.wins}–${r.losses}${r.ties?`–${r.ties}`:''}`;}

function h2hActualPair(games,a,b) {
 return (games||[]).filter(g=>(+g.franchise_1===+a&&+g.franchise_2===+b)||(+g.franchise_1===+b&&+g.franchise_2===+a))
  .map(g=>{
   const as=+g.franchise_1===+a?num(g.score_1):num(g.score_2);
   const bs=+g.franchise_1===+b?num(g.score_1):num(g.score_2);
   const diff=Math.round((as-bs)*100);
   return {game:g,season:+g.season,week:+g.week,a:as,b:bs,result:diff>0?'W':diff<0?'L':'T',margin:Math.abs(diff)/100};
  }).sort((x,y)=>y.season-x.season||y.week-x.week);
}

function h2hPortraitName(id,name){
 return `<span class="fig-h2h-person">${ownerAvatar(id,'fig-h2h-avatar')}<span>${esc(displayOwnerName(name,id))}</span></span>`;
}

async function h2h(){
 await load(['standingsCareer','h2h','games']);navActive('');
 const teams=[...(DATA.standingsCareer||[])].sort((a,b)=>+a.franchise_id-+b.franchise_id);
 const byId=new Map(teams.map(t=>[+t.franchise_id,t]));
 let selected=String(teams[0]?.franchise_id??'');
 const comparisons=new Map();
 const compare=(a,b)=>{
  const key=`${a}:${b}`;
  if(!comparisons.has(key)){
   const ap=h2hRecord(h2hAllPlayPair(DATA.games,a,b));
   comparisons.set(key,ap);
  }
  return comparisons.get(key);
 };
 const list=()=>{
  const records=(DATA.h2h||[]).filter(x=>+x.franchise_id===+selected).map(x=>{
   const a=+x.franchise_id,b=+x.opponent_franchise_id;
   return {...x,a,b,ap:compare(a,b),winRate:num(x.games)?100*(num(x.wins)+num(x.ties)/2)/num(x.games):0};
  });
  // Always show the selected team's strongest actual head-to-head rivalries first.
  return records.sort((a,b)=>b.winRate-a.winRate||num(b.wins)-num(a.wins)||num(b.games)-num(a.games)||a.b-b.b);
 };
 const render=()=>{
  const records=list();
  const cards=records.map(x=>{
   const actual={wins:num(x.wins),losses:num(x.losses),ties:num(x.ties)};
   return `<a class="fig-h2h-tile" href="#/matchup/${x.a}/${x.b}">
     <div class="fig-h2h-matchup">${h2hPortraitName(x.a,x.owner)}<span class="fig-h2h-vs">VS</span>${h2hPortraitName(x.b,x.opponent)}</div>
     <div class="fig-h2h-tile-stats">
       <div><span>ACTUAL HEAD-TO-HEAD</span><strong>${h2hRecordText(actual)}</strong><small>${num(x.games)} official matchups</small></div>
       <div><span>ALL-PLAY</span><strong>${h2hRecordText(x.ap)}</strong><small>${x.ap.games} shared weeks</small></div>
     </div>
     <div class="fig-h2h-view">VIEW RIVALRY HISTORY <span aria-hidden="true">→</span></div>
   </a>`;
  }).join('');
  $('#h2hResults').innerHTML=`<div class="fig-h2h-count">${records.length} rivalries for ${esc(displayOwnerName(byId.get(+selected)?.owner_name,+selected))} · highest head-to-head win % first</div><div class="fig-h2h-grid">${cards||'<div class="empty">No matchups found.</div>'}</div>`;
 };
 app.innerHTML=hero('LEAGUE HISTORY','HEAD-TO-HEAD','Actual matchups and the games you would have won against every other team.')+
  `<section class="section fig-h2h-page">
   
   <div class="control-label">CHOOSE A TEAM</div>
   ${pills('h2hTeamPills',teams.map(t=>({value:t.franchise_id,label:displayOwnerName(t.owner_name,t.franchise_id)})),selected)}
   <div id="h2hResults" class="fig-h2h-results"></div>
  </section>`;
 bindPills('h2hTeamPills',v=>{selected=v;render()});
 render();
}

async function matchupHistory(a,b){
 await load(['standingsCareer','h2h','games']);navActive('');
 a=+a;b=+b;
 const teams=DATA.standingsCareer||[];
 const ta=teams.find(x=>+x.franchise_id===a),tb=teams.find(x=>+x.franchise_id===b);
 if(!ta||!tb||a===b){app.innerHTML='<div class="empty">Matchup not found.</div>';return}
 const actual=h2hActualPair(DATA.games,a,b);
 const allplay=h2hAllPlayPair(DATA.games,a,b);
 const totals=h2hRecord(actual),ap=h2hRecord(allplay);
 const playoffWeeks=allplay.filter(x=>x.phase==='Playoffs').length;
 const nameA=displayOwnerName(ta.owner_name,a),nameB=displayOwnerName(tb.owner_name,b);
 const years=[...new Set([...actual,...allplay].map(x=>x.season))].sort((x,y)=>y-x);
 const summary=`<div class="fig-h2h-battle">
   <div>${h2hPortraitName(a,ta.owner_name)}</div>
   <span class="fig-h2h-versus">VS</span>
   <div>${h2hPortraitName(b,tb.owner_name)}</div>
  </div>
  <div class="fig-h2h-summary">
   <div><span>ACTUAL HEAD-TO-HEAD</span><strong>${h2hRecordText(totals)}</strong><small>${totals.games} completed matchups · ${pct(totals.pct)} win rate</small></div>
   <div><span>ALL-PLAY AGAINST ${esc(nameB.toUpperCase())}</span><strong>${h2hRecordText(ap)}</strong><small>${ap.games} shared weeks (${playoffWeeks} playoff) · ${pct(ap.pct)} win rate</small></div>
  </div>`;
 const seasons=years.map(year=>{
  const games=actual.filter(x=>x.season===year),weeks=allplay.filter(x=>x.season===year);
  const ar=h2hRecord(games),pr=h2hRecord(weeks);
  const playoffCount=weeks.filter(x=>x.phase==='Playoffs').length;
  const regularCount=weeks.length-playoffCount;
  return `<div class="fig-h2h-season">
   <div class="fig-h2h-season-title"><strong>${year}</strong><span>${regularCount} regular · ${playoffCount} playoff weeks</span></div>
   <div class="fig-h2h-season-stats">
    <div><span>ACTUAL H2H</span><strong>${h2hRecordText(ar)}</strong><small>${ar.games} matchups</small></div>
    <div><span>ALL-PLAY</span><strong>${h2hRecordText(pr)}</strong><small>${pct(pr.pct)} win rate</small></div>
   </div>
   <details class="fig-h2h-weeks"><summary>SEE ${year} WEEK-BY-WEEK COMPARISON <span aria-hidden="true">⌄</span></summary>
    ${playoffCount?'<p class="fig-h2h-week-note">PO = playoff week in which both teams played a completed game.</p>':''}
    <div class="fig-h2h-week-head"><span>WEEK</span><span>${esc(nameA.toUpperCase())}</span><span>${esc(nameB.toUpperCase())}</span><span>RESULT</span></div>
    ${weeks.sort((x,y)=>x.week-y.week).map(x=>`<div class="fig-h2h-week"><span class="fig-h2h-week-id">W${x.week}${x.phase==='Playoffs'?'<small class="fig-h2h-playoff-mark">PO</small>':''}</span><span>${money(x.a)}</span><span>${money(x.b)}</span><b class="fig-h2h-result fig-h2h-result-${x.result.toLowerCase()}">${x.result}</b></div>`).join('')}
   </details>
  </div>`;
 }).join('');
 const matches=actual.map(x=>{
  const g=x.game;
  return `<a class="fig-h2h-actual-game" href="#/game/${g.season}/${g.week}/${g.matchup_id}">
    <div class="fig-h2h-game-when"><strong>${g.season} · WEEK ${g.week}</strong><span>${esc(g.game_type)}</span></div>
    <div class="fig-h2h-game-score"><span class="${x.result==='W'?'fig-h2h-game-winner':''}">${money(x.a)}</span><small>–</small><span class="${x.result==='L'?'fig-h2h-game-winner':''}">${money(x.b)}</span><b class="fig-h2h-result fig-h2h-result-${x.result.toLowerCase()}">${x.result}</b></div>
    <div class="fig-h2h-game-view">VIEW LINEUPS →</div>
   </a>`;
 }).join('');
 app.innerHTML=hero('RIVALRY ARCHIVE',`${esc(nameA.toUpperCase())} VS ${esc(nameB.toUpperCase())}`,'Historical records from the first team’s perspective. All-play includes regular-season weeks and playoff weeks when both teams played.')+
  `<section class="section fig-h2h-detail"><a class="fig-h2h-back" href="#/h2h">← ALL HEAD-TO-HEAD RIVALRIES</a>${summary}</section>`+
  section('ALL-PLAY BY SEASON',`<div class="fig-h2h-seasons">${seasons}</div>`,'Compare shared regular-season weeks and playoff weeks when both teams played, even if they did not meet directly.')+
  section('ACTUAL MATCHUP HISTORY',`<div class="fig-h2h-game-legend"><b>${esc(nameA)}</b> score <span>–</span> <b>${esc(nameB)}</b> score</div><div class="fig-h2h-games">${matches||'<p>No official meetings yet.</p>'}</div>`,'');
}


// Draft selections are credited to the fantasy franchise that actually MADE
// each pick, not its original pick-slot holder. The separate audit resolves
// original ownership for traded rookie choices (and supported startup picks).
function figDraftAuditMap(rows){
 const map=new Map();
 for(const row of rows||[]){
  const key=String(row.draft_id)+'|'+String(row.pick_no);
  if(row.resolution_status==='DIRECT_DRAFT_SLOT_MATCH'||
     row.resolution_status==='UNIQUE_OWNER_ROUND_MATCH'){
   const original=Number(row.original_franchise);
   if(Number.isInteger(original)&&original>=1&&original<=10)map.set(key,original);
  }
 }
 return map;
}
function figDraftOriginal(pick,map){
 return map.get(String(pick.draft_id)+'|'+String(pick.pick_no))||null;
}
function figDraftTeamTotals(picks,teamId,origins){
 const owned=picks.filter(x=>+x.franchise_id===teamId);
 const acquired=owned.filter(x=>figDraftOriginal(x,origins)!==null&&figDraftOriginal(x,origins)!==teamId);
 const sent=picks.filter(x=>figDraftOriginal(x,origins)===teamId&&+x.franchise_id!==teamId);
 return {owned,acquired,sent};
}
function figDraftPlayerName(x){return String(x.draft_full_name||x.player_name||'Unknown selection')}
// The Sleeper export labels rounds 2+ as 2.11, 2.12, etc. because its
// pick_in_round is actually the overall pick. Derive the true 01–10 slot.
function figDraftRoundSlot(pick){
 const round=Number(pick?.round),overall=Number(pick?.pick_no);
 if(Number.isInteger(round)&&round>=1&&Number.isInteger(overall)&&overall>=1){
  const slot=overall-(round-1)*10;
  if(slot>=1&&slot<=10)return slot;
 }
 const fallback=Number(pick?.pick_in_round);
 return Number.isInteger(fallback)&&fallback>=1&&fallback<=10?fallback:null;
}
function figDraftPickLabel(x){
 const slot=figDraftRoundSlot(x);
 return slot!==null?Number(x.round)+'.'+String(slot).padStart(2,'0'):String(x.pick_label||('Round '+x.round+' · Overall '+x.pick_no));
}
function figDraftPersonRow(pick,originals,includeTeam=false){
 const player=figDraftPlayerName(pick),by=Number(pick.franchise_id),original=figDraftOriginal(pick,originals);
 const different=original&&original!==by;
 return '<div class="fig-draft-selection">'+
  '<div class="fig-draft-selection-num"><strong>'+esc(figDraftPickLabel(pick))+'</strong><span>OVERALL #'+esc(pick.pick_no)+'</span></div>'+
  '<div class="fig-draft-selection-main">'+
    playerLink(String(pick.player_id||''),player,'fig-draft-player-link')+
    '<div class="fig-draft-selection-meta">'+esc(pick.position||pick.draft_position||'–')+
    ' · '+esc(pick.draft_nfl_team||'NFL TEAM UNKNOWN')+
    (different?' · <span class="fig-draft-pick-traded">ORIG. '+esc(OWNER_DISPLAY_BY_ID[original])+'</span>':'')+
    (includeTeam?' · SELECTED BY '+esc(OWNER_DISPLAY_BY_ID[by]):'')+
    '</div></div>'+
  (includeTeam?'<a class="fig-draft-selection-team" href="#/draft/'+encodeURIComponent(pick.draft_season)+'/team/'+by+'">VIEW '+esc(OWNER_DISPLAY_BY_ID[by])+' ›</a>':
    '<a class="fig-draft-selection-team" href="#/player/'+encodeURIComponent(pick.player_id||'')+'">PLAYER ›</a>')+
 '</div>';
}
// The Draft tab is an all-years directory; franchise history lives under Teams.
// A year's complete draft board expands in place rather than replacing other years.
// League slot baselines. Rookie values are owner-supplied and fixed.
const FIG_ROOKIE_SLOT_VALUES=[
 [6300,5510,4725,3940,3520,3100,2680,2265,2045,1925],
 [1600,1375,1105,992,878,765,700,635,570,505],
 [464,423,381,340,300,270,240,210,189,168],
 [146,125,121,118,114,110,105,102,98,95]
];
// Draft grading applies to rookie selections only. 2023 startup stays an archive.
function figDraftSlotValue(pick){
 if(String(pick?.draft_season)==='2023'||String(pick?.draft_class||'').toLowerCase()!=='rookie')return null;
 const round=Number(pick?.round),slot=figDraftRoundSlot(pick);
 if(!Number.isInteger(round)||round<1||round>4||!Number.isInteger(slot)||slot<1||slot>10)return null;
 return FIG_ROOKIE_SLOT_VALUES[round-1][slot-1];
}
function figDraftGradeLetter(current,slot,pick){
 if(current===null||slot===null||!Number.isFinite(current)||!Number.isFinite(slot))return '–';
 const gain=current-slot,ratio=slot>0?current/slot:0;
 const lateRookie=String(pick?.draft_class||'').toLowerCase()==='rookie'&&+pick.round>=3&&+pick.round<=4;
 if(current>=6500&&gain>=3000)return 'S';
 if(current>=2300&&gain>=1400)return 'A';
 // A 3rd/4th-round rookie returning at least twice its slot cost earns B or better.
 if((current>=1100&&gain>=400)||(lateRookie&&(ratio>=2||(current>=550&&gain>=200))))return 'B';
 // Retaining at least 80% of a rookie pick's original cost is a C minimum.
 if(ratio>=.8)return 'C';
 if(current<=50||ratio<.2&&slot>=400)return 'F';
 return 'D';
}
const FIG_GRADE_POINTS={S:5,A:4,B:3,C:2,D:1,F:0};
function figDraftGrade(pick){
 const slot=figDraftSlotValue(pick);
 if(slot===null)return null;
 const current=raPlayer(pick.player_id);
 const ratio=current===null?null:current/slot;
 return {slot,current,ratio,delta:current===null?null:current-slot,letter:figDraftGradeLetter(current,slot,pick)};
}
function figDraftGradeStrip(pick){
 const z=figDraftGrade(pick);
 if(!z)return '';
 const valid=z.current!==null;
 return '<div class="fig-draft-grade-strip '+(valid?'grade-'+z.letter.toLowerCase():'grade-unknown')+'">'+
  '<span class="fig-draft-grade-letter"><b>'+esc(z.letter)+'</b><small>FIG GRADE</small></span>'+
  '<span><b>'+money(z.slot)+'</b><small>SLOT VALUE</small></span>'+
  '<span><b>'+(valid?money(z.current):'–')+'</b><small>CURRENT VALUE</small></span>'+
  '<span><b>'+(valid?(z.delta>0?'+':'')+money(z.delta):'–')+'</b><small>VALUE CHANGE</small></span>'+
  '<span class="fig-draft-grade-ratio"><b>'+(valid?Math.round(z.ratio*100)+'%':'PENDING')+'</b><small>RETURN %</small></span></div>';
}
function figDraftGradeSummary(picks){
 const scoped=picks.map(figDraftGrade).filter(Boolean),valued=scoped.filter(x=>x.current!==null);
 const slot=valued.reduce((sum,x)=>sum+x.slot,0),current=valued.reduce((sum,x)=>sum+x.current,0);
 const ratio=slot?current/slot:null,delta=current-slot;
 const counts={S:0,A:0,B:0,C:0,D:0,F:0};
 valued.forEach(x=>counts[x.letter]++);
 const score=valued.length?valued.reduce((sum,x)=>sum+FIG_GRADE_POINTS[x.letter],0)/valued.length:null;
 const letter=score===null?'–':score>=4.5?'S':score>=3.5?'A':score>=2.5?'B':score>=1.5?'C':score>=.5?'D':'F';
 return {eligible:scoped.length,valued:valued.length,slot,current,ratio,delta,counts,score,letter};
}
function figDraftGradeOverview(picks,label){
 const z=figDraftGradeSummary(picks);
 if(!z.eligible)return '';
 return '<div class="fig-draft-grade-overview"><div class="fig-draft-grade-overview-intro">'+
  '<span>FIG ROOKIE DRAFT RETURNS</span><h3>'+esc(label)+'</h3></div>'+
  '<div class="fig-draft-grade-overview-score"><strong class="fig-return-pct">'+(z.ratio===null?'–':Math.round(z.ratio*100)+'%')+'</strong><span>RETURN %</span>'+
  '<small>TOTAL VALUE / SLOT COST</small></div>'+
  '<div class="fig-draft-grade-overview-stats"><span><b>'+money(z.slot)+'</b> SLOT VALUE</span>'+
  '<span><b>'+money(z.current)+'</b> CURRENT VALUE</span>'+
  '<span><b>'+(z.delta>0?'+':'')+money(z.delta)+'</b> VALUE GAIN</span>'+
  '<span><b>'+z.valued+'/'+z.eligible+'</b> VALUED</span></div></div>';
}

// Filter and sort rookie selections across every franchise without losing pick identity.
function figDraftExplorerSelect(rows,opts){
 const q=String(opts.query||'').trim().toLowerCase();
 const band=String(opts.returnBand||'all');
 const minValue=opts.minValue===''||opts.minValue===null||opts.minValue===undefined?null:Number(opts.minValue);
 const filtered=rows.filter(x=>{
  const p=x.pick,z=x.grade;
  if(q&&!x.searchText.includes(q))return false;
  if(opts.year&&opts.year!=='all'&&String(p.draft_season)!==String(opts.year))return false;
  if(opts.round&&opts.round!=='all'&&String(p.round)!==String(opts.round))return false;
  if(opts.team&&opts.team!=='all'&&String(p.franchise_id)!==String(opts.team))return false;
  if(opts.grade&&opts.grade!=='all'&&z.letter!==opts.grade)return false;
  if(minValue!==null&&Number.isFinite(minValue)&&!(z.current!==null&&z.current>=minValue))return false;
  if(band!=='all'){
   const r=z.ratio;
   if(r===null)return band==='pending';
   if(band==='200+'&&r<2)return false;
   if(band==='100-199'&&(r<1||r>=2))return false;
   if(band==='80-99'&&(r<.8||r>=1))return false;
   if(band==='1-79'&&(r<=0||r>=.8))return false;
   if(band==='0'&&r!==0)return false;
   if(band==='pending')return false;
  }
  return true;
 });
 const mode=String(opts.sort||'draft');
 const sortValue=x=>{
  const z=x.grade;
  if(mode==='grade')return FIG_GRADE_POINTS[z.letter]??-1;
  if(mode==='gain')return z.delta===null?-Infinity:z.delta;
  if(mode==='return')return z.ratio===null?-Infinity:z.ratio;
  if(mode==='slot')return z.slot===null?-Infinity:z.slot;
  return z.current===null?-Infinity:z.current;
 };
 filtered.sort((a,b)=>
  (mode==='draft'?0:sortValue(b)-sortValue(a))||
  Number(b.pick.draft_season)-Number(a.pick.draft_season)||
  Number(a.pick.pick_no)-Number(b.pick.pick_no)||
  Number(a.pick.franchise_id)-Number(b.pick.franchise_id)
 );
 return filtered;
}

function figDraftFranchiseHistory(id,preferredYear){
 const all=DATA.draftPicks||[],origins=figDraftAuditMap(DATA.draftAudit||[]);
 const valueMap=new Map((DATA.draftValue||[]).map(x=>[String(x.draft_id)+'|'+String(x.pick_no),x]));
 const ra=DATA.raValues||{},raPlayers=ra.players||{};
 const years=[...new Set(all.map(x=>String(x.draft_season)))].sort((a,b)=>+b-+a);
 const selected=years.includes(String(preferredYear))?String(preferredYear):null;
 const teamPicks=all.filter(x=>+x.franchise_id===+id);
 const stats=figDraftTeamTotals(all,+id,origins);
 const allMetrics=teamPicks.map(x=>valueMap.get(String(x.draft_id)+'|'+String(x.pick_no))).filter(Boolean);
 const careerStarts=allMetrics.reduce((v,x)=>v+Number(x.franchise_starts||0),0);
 const careerPoints=allMetrics.reduce((v,x)=>v+Number(x.franchise_starter_points||0),0);
 const rookiePicks=teamPicks.filter(x=>String(x.draft_season)!=='2023');
 const marketPicks=selected?rookiePicks.filter(x=>String(x.draft_season)===selected):rookiePicks;
 const valued=marketPicks.map(x=>raPlayers[String(x.player_id)]?.value).filter(x=>x!==null&&x!==undefined&&Number.isFinite(+x));
 const currentMarketTotal=valued.reduce((v,x)=>v+Number(x),0);
 const valueTimestamp=ra.updated_at?new Date(ra.updated_at).toLocaleDateString():'last available refresh';
 const yearLinks='<nav class="fig-team-draft-filter" aria-label="Filter draft history by year">'+
   '<a href="#/team/'+id+'/drafts"'+(!selected?' class="active"':'')+'>ALL YEARS</a>'+
   '<span class="fig-team-draft-filter-label">ROOKIE</span>'+
   years.filter(y=>y!=='2023').map(y=>'<a href="#/team/'+id+'/drafts/'+y+'"'+(selected===y?' class="active"':'')+'>'+y+'</a>').join('')+
   (years.includes('2023')?'<span class="fig-team-draft-filter-label">STARTUP</span><a href="#/team/'+id+'/drafts/2023"'+(selected==='2023'?' class="active"':'')+'>2023</a>':'')+'</nav>';
 const totals='<div class="fig-team-draft-metrics">'+
   [['TOTAL PICKS MADE',stats.owned.length],['ACQUIRED PICKS USED',stats.acquired.length],
    ['FANTASY STARTS FROM PICKS',careerStarts],['STARTER POINTS FROM PICKS',money(careerPoints)]].map(([label,val])=>
      '<div><strong>'+esc(val)+'</strong><span>'+label+'</span></div>').join('')+'</div>';
 const classes=(selected?[selected]:years).map(year=>{
  const yearPicks=teamPicks.filter(x=>String(x.draft_season)===year).sort((a,b)=>+a.pick_no-+b.pick_no);
  const otherPicks=all.filter(x=>String(x.draft_season)===year);
  const tradedAway=otherPicks.filter(x=>figDraftOriginal(x,origins)===+id&&+x.franchise_id!==+id);
  const acquired=yearPicks.filter(x=>figDraftOriginal(x,origins)!==null&&figDraftOriginal(x,origins)!==+id);
  const pickedMetrics=yearPicks.map(x=>valueMap.get(String(x.draft_id)+'|'+String(x.pick_no))).filter(Boolean);
  const starts=pickedMetrics.reduce((n,x)=>n+Number(x.franchise_starts||0),0);
  const pts=pickedMetrics.reduce((n,x)=>n+Number(x.franchise_starter_points||0),0);
  const startup=year==='2023';
  const yearGrade=startup?null:figDraftGradeSummary(yearPicks);
  const rounds=[...new Set(yearPicks.map(x=>+x.round))].sort((a,b)=>a-b);
  const originalCount=tradedAway.length;
  return '<section class="fig-team-draft-year"><div class="fig-team-draft-year-top"><div><span>'+esc(yearPicks[0]?.draft_class||otherPicks[0]?.draft_class||'Draft')+' DRAFT</span>'+
     '<h3>'+year+' · '+esc(OWNER_DISPLAY_BY_ID[+id])+'</h3></div><a href="#/draft/'+year+'">FULL '+year+' BOARD ↗</a></div>'+
    '<div class="fig-team-draft-year-figures"><span><b>'+yearPicks.length+'</b> selections</span><span><b>'+acquired.length+'</b> acquired picks</span>'+
     '<span><b>'+starts+'</b> franchise starts</span><span><b>'+money(pts)+'</b> points produced</span>'+ 
     (startup?'':'<span class="fig-draft-year-grade"><b>'+(yearGrade.ratio===null?'–':Math.round(yearGrade.ratio*100)+'%')+'</b> RETURN % · '+yearGrade.valued+'/'+yearGrade.eligible+' VALUED</span>')+'</div>'+
    (rounds.map(round=>'<div class="fig-team-draft-round"><h4>ROUND '+round+'</h4>'+
      yearPicks.filter(x=>+x.round===round).map(pick=>{
       const key=String(pick.draft_id)+'|'+String(pick.pick_no),prod=valueMap.get(key)||{};
       const raValue=raPlayers[String(pick.player_id)]?.value;
       const origin=figDraftOriginal(pick,origins),taken=Number(pick.franchise_id);
       const note=origin&&origin!==taken?' · ORIGINALLY '+esc(OWNER_DISPLAY_BY_ID[origin]):'';
       return '<article class="fig-team-draft-pick"><div class="fig-team-draft-pick-no"><b>'+esc(figDraftPickLabel(pick))+'</b>'+
        '<small>OVERALL '+esc(pick.pick_no)+'</small></div>'+
        '<div class="fig-team-draft-pick-player">'+playerLink(pick.player_id,figDraftPlayerName(pick),'fig-draft-player-link')+
        '<span>'+esc(pick.position||pick.draft_position||'')+' · '+esc(pick.draft_nfl_team||'')+note+'</span></div>'+
        '<div class="fig-team-draft-pick-values">'+(startup?'':'<div><b>'+(raValue!=null&&Number.isFinite(+raValue)?money(raValue):'–')+'</b><small>RA CURRENT VALUE</small></div>')+
        '<div><b>'+money(prod.franchise_starter_points||0)+'</b><small>FRANCHISE PTS</small></div>'+
        '<div><b>'+num(prod.franchise_starts||0)+'</b><small>FANTASY STARTS</small></div></div>'+figDraftGradeStrip(pick)+'</article>';
      }).join('')+'</div>').join('')||'<p class="fig-team-draft-none">No selections in this draft.</p>')+
    '<details class="fig-team-draft-traded"><summary>ORIGINAL PICKS USED BY OTHER TEAMS ('+originalCount+')</summary>'+
      (tradedAway.map(x=>'<div class="fig-team-draft-gone"><b>'+esc(figDraftPickLabel(x))+'</b> · '+
        playerLink(x.player_id,figDraftPlayerName(x),'fig-draft-gone-player')+
        '<span>SELECTED BY '+esc(OWNER_DISPLAY_BY_ID[+x.franchise_id])+'</span></div>').join('')||
       '<p>No original picks from this year are confirmed as used by other teams.</p>')+'</details></section>';
 }).join('');
 return '<section class="fig-team-draft-history"><div class="fig-team-draft-intro">'+
  '<div><h2>FRANCHISE DRAFT HISTORY</h2></div>'+
  '</div>'+ 
  totals+(selected==='2023'?'':figDraftGradeOverview(marketPicks,selected?'YEAR '+selected+' ROOKIE RETURNS':'ALL ROOKIE DRAFT RETURNS'))+
  (selected==='2023'?'':'<div class="fig-team-draft-market"><div><strong>'+money(currentMarketTotal)+'</strong><span>ROOKIE PICKS · CURRENT VALUE</span></div>'+
  '<p>'+valued.length+'/'+marketPicks.length+' valued · '+esc(valueTimestamp)+'</p></div>')+
  yearLinks+classes+'</section>';
}
async function draft(selectedYear){
 if(String(selectedYear)==='2023'){location.hash='#/draft';return;}
 await load(['draftPicks','draftAudit','raValues']);navActive('draft');
 const all=(DATA.draftPicks||[]).filter(p=>String(p.draft_class||'').toLowerCase()==='rookie');
 const years=[...new Set(all.map(x=>String(x.draft_season)))].sort((a,b)=>+b-+a);
 if(!years.length){app.innerHTML=hero('LEAGUE ARCHIVE','DRAFT RANKINGS','')+'<div class="empty">No rookie draft history available.</div>';return}
 const year=years.includes(String(selectedYear))?String(selectedYear):'all';
 const scoped=year==='all'?all:all.filter(x=>String(x.draft_season)===year);
 const picks=scoped.slice().sort((a,b)=>+a.pick_no-+b.pick_no);
 const origins=figDraftAuditMap(DATA.draftAudit||[]);
 const total=figDraftGradeSummary(scoped);
 const nav='<nav class="fig-draft-rank-nav" aria-label="Draft ranking seasons">'+
  '<a class="fig-draft-rank-year'+(year==='all'?' active':'')+'" href="#/draft">ALL ROOKIES</a>'+
  years.map(y=>'<a class="fig-draft-rank-year'+(year===y?' active':'')+'" href="#/draft/'+encodeURIComponent(y)+'">'+esc(y)+' ROOKIES</a>').join('')+'</nav>';
 const byTeam=Array.from({length:10},(_,i)=>i+1).map(id=>{
  const selections=scoped.filter(p=>+p.franchise_id===id);
  return {id,name:OWNER_DISPLAY_BY_ID[id]||'Team '+id,picks:selections.length,grade:figDraftGradeSummary(selections)};
 });
 const metricOptions=[['value','CURRENT VALUE'],['gain','VALUE GAIN'],['return','RETURN %']];
 let sort='value';
 const sortNumber=(t,key)=>{
  const z=t.grade;
  if(key==='gain')return z.valued?z.delta:-Infinity;
  if(key==='return')return z.ratio===null?-Infinity:z.ratio;
  return z.valued?z.current:-Infinity;
 };
 const sortLabel=(z,key)=>{
  if(!z.valued)return '–';
  if(key==='gain')return (z.delta>0?'+':'')+money(z.delta);
  if(key==='return')return Math.round(z.ratio*100)+'%';
  return money(z.current);
 };
 const renderRanks=()=>{
  $$('.fig-draft-rank-sort').forEach(b=>{b.classList.toggle('active',b.dataset.sort===sort);b.setAttribute('aria-pressed',String(b.dataset.sort===sort));});
  const sorted=byTeam.slice().sort((a,b)=>sortNumber(b,sort)-sortNumber(a,sort)||b.grade.current-a.grade.current||a.id-b.id);
  const host=$('#figDraftRankingList');
  if(!host)return;
  host.innerHTML=sorted.map((t,i)=>{
   const z=t.grade,visible=z.valued>0;
   return '<a class="fig-draft-rank-row" href="#/draft/team/'+t.id+(year==='all'?'':'/'+encodeURIComponent(year))+'">'+
    '<span class="fig-draft-rank-place">'+(i+1)+'</span>'+
    ownerAvatar(t.id,'fig-draft-rank-avatar')+
    '<span class="fig-draft-rank-info"><strong>'+esc(t.name)+'</strong>'+
     '<small>'+t.picks+' picks · '+z.valued+' valued'+(z.counts.S?' · '+z.counts.S+' S':'')+(z.counts.A?' · '+z.counts.A+' A':'')+'</small></span>'+
    '<span class="fig-draft-rank-metrics">'+
     '<span><b>'+ (visible?money(z.current):'–')+'</b><small>VALUE NOW</small></span>'+
     '<span><b>'+ (visible?(z.delta>0?'+':'')+money(z.delta):'–')+'</b><small>VALUE GAIN</small></span>'+
     '<span><b class="fig-draft-rank-return-pct">'+(z.ratio===null?'–':Math.round(z.ratio*100)+'%')+'</b><small>RETURN %</small></span>'+
    '</span>'+
    '<span class="fig-draft-rank-feature"><strong>'+esc(sortLabel(z,sort))+'</strong><small>'+esc(metricOptions.find(x=>x[0]===sort)[1])+'</small></span>'+
    '<span class="fig-draft-rank-open" aria-hidden="true">›</span></a>';
  }).join('');
 };
 const rounds=[...new Set(picks.map(x=>+x.round))].sort((a,b)=>a-b);
 const board=year==='all'?'':rounds.map(round=>{
  const selections=picks.filter(x=>+x.round===round);
  return '<section class="fig-draft-focus-round" id="draft-round-'+round+'">'+
   '<div class="fig-draft-focus-round-heading"><h3>ROUND '+round+'</h3><small>'+selections.length+' PICKS</small></div>'+
   '<div class="fig-draft-focus-picks">'+selections.map(pick=>{
    const id=+pick.franchise_id,origin=figDraftOriginal(pick,origins);
    return '<article class="fig-draft-focus-pick">'+
     '<div class="fig-draft-focus-pick-no"><b>'+esc(figDraftPickLabel(pick))+'</b><small>#'+esc(pick.pick_no)+' OVERALL</small></div>'+
     '<div class="fig-draft-focus-person">'+playerLink(String(pick.player_id||''),figDraftPlayerName(pick),'fig-draft-player-link')+
      '<small>'+esc(pick.position||pick.draft_position||'–')+' · '+esc(pick.draft_nfl_team||'NFL TEAM UNKNOWN')+'</small></div>'+
     '<div class="fig-draft-focus-pick-owner">'+ownerAvatar(id,'fig-draft-focus-owner-avatar')+
      '<span><a href="#/draft/team/'+id+'/'+encodeURIComponent(year)+'">'+esc(OWNER_DISPLAY_BY_ID[id]||'Team '+id)+' ↗</a>'+
      '<small>'+(origin&&origin!==id?'Originally '+esc(OWNER_DISPLAY_BY_ID[origin]||'Team '+origin):'Drafting franchise')+'</small></span></div>'+
      figDraftGradeStrip(pick)+'</article>';
   }).join('')+'</div></section>';
 }).join('');
 const jumps=rounds.length>4?'<nav class="fig-draft-focus-round-links" aria-label="Jump to draft round"><span>ROUND</span>'+
  rounds.map(r=>'<button type="button" data-round="'+r+'">'+r+'</button>').join('')+'</nav>':'';

 const explorerRows=year==='all'?all.map(pick=>{
  const player=figDraftPlayerName(pick),team=OWNER_DISPLAY_BY_ID[+pick.franchise_id]||'Team '+pick.franchise_id;
  const label=figDraftPickLabel(pick),grade=figDraftGrade(pick);
  return {pick,player,team,label,grade,searchText:[
   player,team,label,pick.pick_no,pick.draft_season,pick.position||pick.draft_position,pick.draft_nfl_team
  ].join(' ').toLowerCase()};
 }):[];
 const optionList=(entries)=>entries.map(([value,label])=>
  '<option value="'+esc(value)+'">'+esc(label)+'</option>').join('');
 const explorer=year==='all'?
  '<section class="fig-draft-explorer" id="figDraftExplorer" aria-labelledby="figDraftExplorerTitle">'+
   '<div class="fig-draft-explorer-header"><div><span class="eyebrow">ALL TEAMS · ALL ROOKIE YEARS</span>'+
    '<h2 id="figDraftExplorerTitle">EXPLORE EVERY ROOKIE PICK</h2>'+
    '<small>Search and compare selections from every franchise in one place.</small></div>'+
    '<span class="fig-draft-explorer-total">'+explorerRows.length+' PICKS</span></div>'+
   '<div class="fig-draft-explorer-controls">'+
    '<label class="fig-draft-explorer-search">SEARCH PICKS<input id="figDraftExplorerSearch" type="search" placeholder="Player, team, pick, position..." autocomplete="off"></label>'+
    '<label>GRADE<select id="figDraftExplorerGrade">'+optionList([['all','All grades'],...['S','A','B','C','D','F','–'].map(x=>[x,x==='–'?'Not valued':x])])+'</select></label>'+
    '<label>RETURN %<select id="figDraftExplorerReturn">'+optionList([['all','Any return'],['200+','200%+'],['100-199','100–199%'],['80-99','80–99%'],['1-79','Above 0%, below 80%'],['0','0%'],['pending','Not valued']])+'</select></label>'+
    '<label>YEAR<select id="figDraftExplorerYear">'+optionList([['all','All years'],...years.map(y=>[y,y])])+'</select></label>'+
    '<label>ROUND<select id="figDraftExplorerRound">'+optionList([['all','All rounds'],['1','Round 1'],['2','Round 2'],['3','Round 3'],['4','Round 4']])+'</select></label>'+
    '<label>TEAM<select id="figDraftExplorerTeam">'+optionList([['all','All teams'],...byTeam.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(x=>[String(x.id),x.name])])+'</select></label>'+
    '<label>MIN CURRENT VALUE<input id="figDraftExplorerMin" type="number" min="0" step="1" inputmode="numeric" placeholder="Any value"></label>'+
    '<label>SORT PICKS<select id="figDraftExplorerSort">'+optionList([['draft','Draft order'],['return','Highest return %'],['gain','Largest value gain'],['value','Highest current value'],['grade','Highest grade'],['slot','Highest slot value']])+'</select></label>'+
    '<button type="button" class="fig-draft-explorer-reset" id="figDraftExplorerReset">RESET FILTERS</button>'+
   '</div>'+
   '<div class="fig-draft-explorer-results"><span id="figDraftExplorerCount" aria-live="polite"></span>'+
   '<div class="fig-draft-explorer-list" id="figDraftExplorerList"></div>'+
   '<button type="button" class="fig-draft-explorer-more" id="figDraftExplorerMore">SHOW MORE PICKS ↓</button></div>'+
  '</section>':'';
 const boardDetail=year==='all'?'':'<details class="fig-draft-rank-board" open><summary><span><strong>COMPLETE '+year+' ROOKIE DRAFT BOARD</strong>'+
  '<small>'+picks.length+' selections · '+rounds.length+' rounds</small></span><span><span class="fig-draft-board-hide">HIDE PICKS ▴</span><span class="fig-draft-board-show">SHOW PICKS ▾</span></span></summary>'+
  '<div class="fig-draft-rank-board-body">'+jumps+'<div class="fig-draft-focus-board">'+board+'</div></div></details>';
 app.innerHTML=hero('DRAFT ARCHIVE','DRAFT RANKINGS','')+
  '<div class="fig-draft-archive fig-draft-focus fig-draft-rank-page">'+nav+
  '<section class="fig-draft-rank-main"><div class="fig-draft-rank-head"><div><span class="eyebrow">'+(year==='all'?'ALL ROOKIE DRAFTS':'ROOKIE DRAFT')+'</span>'+
   '<h2>TEAM DRAFT VALUE RANKINGS</h2>'+
   '<small>'+scoped.length+' picks · '+total.valued+' valued</small></div>'+
   '<div class="fig-draft-rank-overall"><b>'+money(total.current)+'</b><small>LEAGUE DRAFT VALUE</small></div></div>'+
  '<div class="fig-draft-rank-toolbar"><span>SORT BY</span>'+
   metricOptions.map(([value,label])=>'<button type="button" class="fig-draft-rank-sort'+(value==='value'?' active':'')+'" data-sort="'+value+'" aria-pressed="'+(value==='value'?'true':'false')+'">'+label+'</button>').join('')+'</div>'+
  '<div class="fig-draft-rank-list" id="figDraftRankingList"></div></section>'+
  explorer+boardDetail+
  '</div>';
 $$('.fig-draft-rank-sort').forEach(b=>{b.onclick=()=>{sort=b.dataset.sort;renderRanks();};});
 renderRanks();

 if(year==='all'){
  const fields={
   query:$('#figDraftExplorerSearch'),grade:$('#figDraftExplorerGrade'),
   returnBand:$('#figDraftExplorerReturn'),year:$('#figDraftExplorerYear'),
   round:$('#figDraftExplorerRound'),team:$('#figDraftExplorerTeam'),
   minValue:$('#figDraftExplorerMin'),sort:$('#figDraftExplorerSort')
  };
  const list=$('#figDraftExplorerList'),count=$('#figDraftExplorerCount'),more=$('#figDraftExplorerMore');
  let shown=40,filtered=[];
  const renderExplorer=()=>{
   const options=Object.fromEntries(Object.entries(fields).map(([key,field])=>[key,field.value]));
   filtered=figDraftExplorerSelect(explorerRows,options);
   const visible=filtered.slice(0,shown);
   count.textContent='Showing '+visible.length+' of '+filtered.length+' matching picks';
   list.innerHTML=visible.length?visible.map(x=>{
    const p=x.pick,z=x.grade,id=+p.franchise_id,valued=z.current!==null;
    const gradeClass='grade-'+(z.letter==='–'?'unknown':z.letter.toLowerCase());
    return '<article class="fig-draft-explorer-pick">'+
     '<div class="fig-draft-explorer-spot"><strong>'+esc(x.label)+'</strong><small>'+esc(p.draft_season)+'</small></div>'+
     '<div class="fig-draft-explorer-player">'+playerLink(String(p.player_id||''),x.player,'fig-draft-player-link')+
      '<small>'+esc(p.position||p.draft_position||'–')+' · '+esc(p.draft_nfl_team||'NFL TEAM UNKNOWN')+'</small></div>'+
     '<a class="fig-draft-explorer-team" href="#/draft/team/'+id+'/'+encodeURIComponent(p.draft_season)+'">'+esc(x.team)+' ↗</a>'+
     '<span class="fig-draft-explorer-grade '+gradeClass+'" aria-label="Draft grade '+esc(z.letter)+'">'+esc(z.letter)+'</span>'+
     '<div class="fig-draft-explorer-metrics">'+
      '<span><b>'+money(z.slot)+'</b><small>SLOT VALUE</small></span>'+
      '<span><b>'+(valued?money(z.current):'–')+'</b><small>VALUE NOW</small></span>'+
      '<span><b>'+(valued?(z.delta>0?'+':'')+money(z.delta):'–')+'</b><small>GAIN / LOSS</small></span>'+
      '<span><b>'+(valued?Math.round(z.ratio*100)+'%':'–')+'</b><small>RETURN %</small></span>'+
     '</div></article>';
   }).join(''):'<div class="fig-draft-explorer-empty">No picks match these filters.</div>';
   more.hidden=filtered.length<=shown;
  };
  for(const field of Object.values(fields)){
   field.addEventListener(field.tagName==='INPUT'?'input':'change',()=>{shown=40;renderExplorer();});
  }
  more.onclick=()=>{shown+=40;renderExplorer();};
  $('#figDraftExplorerReset').onclick=()=>{
   for(const [key,field] of Object.entries(fields))field.value=key==='query'||key==='minValue'?'':key==='sort'?'draft':'all';
   shown=40;renderExplorer();
  };
  renderExplorer();
 }
 $$('.fig-draft-focus-round-links button').forEach(button=>{
  button.onclick=()=>document.getElementById('draft-round-'+button.dataset.round)?.scrollIntoView({behavior:'smooth',block:'start'});
 });
}
// Team drill-down in the Draft area (not the Teams profile).
async function draftTeamRanking(teamId,requestedYear){
 if(String(requestedYear)==='2023'){location.hash='#/draft/team/'+encodeURIComponent(teamId||'');return;}
 await load(['draftPicks','draftAudit','raValues']);navActive('draft');
 const id=Number(teamId);
 if(!Number.isInteger(id)||id<1||id>10){app.innerHTML=hero('DRAFT RANKINGS','TEAM NOT FOUND','');return}
 const all=(DATA.draftPicks||[]).filter(p=>String(p.draft_class||'').toLowerCase()==='rookie');
 const years=[...new Set(all.map(p=>String(p.draft_season)))].sort((a,b)=>Number(a)-Number(b));
 const rookieYears=years;
 const year=rookieYears.includes(String(requestedYear))?String(requestedYear):'all';
 const teamPicks=all.filter(p=>Number(p.franchise_id)===id);
 const scoped=year==='all'?teamPicks:teamPicks.filter(p=>String(p.draft_season)===year);
 const scores=scoped.map(p=>({pick:p,grade:figDraftGrade(p)}));
 const summary=figDraftGradeSummary(scoped);
 const name=OWNER_DISPLAY_BY_ID[id]||'Team '+id,origins=figDraftAuditMap(DATA.draftAudit||[]);
 const back='#/draft'+(year==='all'?'':'/'+year);
 const nav='<nav class="fig-draft-rank-nav" aria-label="Team draft seasons">'+
  '<a class="fig-draft-rank-year'+(year==='all'?' active':'')+'" href="#/draft/team/'+id+'">ALL ROOKIES</a>'+
  rookieYears.map(y=>'<a class="fig-draft-rank-year'+(year===y?' active':'')+'" href="#/draft/team/'+id+'/'+y+'">'+y+'</a>').join('')+'</nav>';
 const metrics=[
  ['CURRENT VALUE',summary.valued?money(summary.current):'–'],
  ['DRAFT SLOT COST',summary.valued?money(summary.slot):'–'],
  ['VALUE GAIN',summary.valued?(summary.delta>0?'+':'')+money(summary.delta):'–'],
  ['RETURN %',summary.ratio===null?'–':Math.round(summary.ratio*100)+'%'],
  ['PICKS VALUED',summary.valued+' / '+summary.eligible]
 ];
 const metricCards='<div class="fig-draft-team-kpis">'+metrics.map(([label,value])=>
  '<div class="fig-draft-team-kpi"><strong>'+esc(value)+'</strong><small>'+esc(label)+'</small></div>').join('')+'</div>';
 const gradeOrder=['S','A','B','C','D','F'];
 const dist=gradeOrder.map(g=>'<div class="fig-draft-team-grade-item grade-'+g.toLowerCase()+'"><b>'+summary.counts[g]+'</b><span>'+g+'</span></div>').join('')+
  '<div class="fig-draft-team-grade-item grade-unknown"><b>'+(summary.eligible-summary.valued)+'</b><span>–</span></div>';
 const yearStats=(year==='all'?rookieYears:[year]).map(y=>{
  const z=figDraftGradeSummary(teamPicks.filter(p=>String(p.draft_season)===y));
  return '<a class="fig-draft-team-season-card" href="#/draft/team/'+id+'/'+y+'"><strong>'+y+'</strong>'+
   '<b>'+ (z.valued?money(z.current):'–')+'</b><span>'+z.valued+'/'+z.eligible+' valued</span>'+
   '<small>'+(z.ratio===null?'–':Math.round(z.ratio*100)+'%')+' RETURN % · '+(z.valued?(z.delta>0?'+':'')+money(z.delta):'–')+' GAIN</small></a>';
 }).join('');
 const valued=scores.filter(x=>x.grade&&x.grade.current!==null);
 const hits=valued.slice().sort((a,b)=>b.grade.delta-a.grade.delta||b.grade.current-a.grade.current).slice(0,3);
 const misses=valued.filter(x=>x.grade.delta<0).sort((a,b)=>a.grade.delta-b.grade.delta).slice(0,3);
 const highlight=(items,title)=>'<div class="fig-draft-team-highlights"><h3>'+title+'</h3>'+
  (items.map(x=>'<a href="#/player/'+encodeURIComponent(x.pick.player_id||'')+'">'+
    '<strong>'+esc(figDraftPlayerName(x.pick))+'</strong>'+
    '<span>'+esc(x.pick.draft_season)+' · '+esc(figDraftPickLabel(x.pick))+'</span>'+
    '<b>'+(x.grade.delta>0?'+':'')+money(x.grade.delta)+'</b></a>').join('')||
    '<p>–</p>')+'</div>';
 const features=valued.length?'<div class="fig-draft-team-feature-grid">'+highlight(hits,'BEST VALUE PICKS')+highlight(misses,'BIGGEST LOSSES')+'</div>':'';
 const sorts=[['gain','VALUE GAIN'],['value','CURRENT VALUE'],['grade','GRADE'],['pick','PICK ORDER']];
 const gradeFilters=['ALL',...gradeOrder,'–'].filter(g=>g==='ALL'||g==='–'&&summary.eligible>summary.valued||summary.counts[g]>0);
 let sort='gain',filter='ALL';
 const pickCards=()=>{
  const filtered=scores.filter(x=>filter==='ALL'||x.grade?.letter===filter);
  const sortNum=x=>{
   if(sort==='grade')return FIG_GRADE_POINTS[x.grade?.letter]??-1;
   if(sort==='value')return x.grade?.current??-Infinity;
   if(sort==='pick')return 0;
   return x.grade?.delta??-Infinity;
  };
  filtered.sort((a,b)=>sort==='pick'?+b.pick.draft_season-+a.pick.draft_season||+a.pick.pick_no-+b.pick.pick_no:
   sortNum(b)-sortNum(a)||(b.grade?.current??-1)-(a.grade?.current??-1)||+b.pick.draft_season-+a.pick.draft_season||+a.pick.pick_no-+b.pick.pick_no);
  return filtered.map(({pick,grade})=>{
   const z=grade||{},available=z.current!==null&&z.current!==undefined;
   const origin=figDraftOriginal(pick,origins);
   const change=available?(z.delta>0?'+':'')+money(z.delta):'–';
   return '<article class="fig-draft-team-pick-item">'+
     '<span class="fig-draft-team-pick-spot"><b>'+esc(figDraftPickLabel(pick))+'</b><small>'+esc(pick.draft_season)+'</small></span>'+
     '<div class="fig-draft-team-pick-person">'+playerLink(String(pick.player_id||''),figDraftPlayerName(pick),'fig-draft-player-link')+
       '<small>'+esc(pick.position||pick.draft_position||'–')+' · '+esc(pick.draft_nfl_team||'–')+
       (origin&&origin!==id?' · PICK FROM '+esc(OWNER_DISPLAY_BY_ID[origin]||'Team '+origin):'')+'</small></div>'+
     '<div class="fig-draft-team-pick-numbers">'+
       '<span><b>'+ (z.slot!==null&&z.slot!==undefined?money(z.slot):'–')+'</b><small>SLOT</small></span>'+
       '<span><b>'+ (available?money(z.current):'–')+'</b><small>NOW</small></span>'+
       '<span><b class="'+(z.delta>0?'fig-draft-positive':z.delta<0?'fig-draft-negative':'')+'">'+change+'</b><small>GAIN</small></span>'+
       '<span><b>'+ (available?Math.round(z.ratio*100)+'%':'–')+'</b><small>RETURN %</small></span>'+
     '</div><span class="fig-draft-team-pick-grade grade-'+(available?String(z.letter).toLowerCase():'unknown')+'">'+esc(available?z.letter:'–')+'</span></article>';
  }).join('')||'<div class="fig-draft-team-empty">No matching picks.</div>';
 };
 const gradeTabs='<div class="fig-draft-team-filters">'+
  gradeFilters.map(g=>'<button type="button" data-grade="'+g+'" class="fig-draft-team-filter'+(g==='ALL'?' active':'')+'">'+esc(g)+'</button>').join('')+'</div>';
 app.innerHTML=hero('DRAFT RANKINGS',esc(name.toUpperCase()),'')+
  '<div class="fig-draft-rank-page fig-draft-team-detail">'+
  '<a class="fig-draft-team-back" href="'+back+'">← BACK TO DRAFT RANKINGS</a>'+nav+
  metricCards+
  '<section class="fig-draft-team-summary"><h2>GRADE BREAKDOWN</h2><div class="fig-draft-team-grades">'+dist+'</div></section>'+
  '<section class="fig-draft-team-years"><h2>BY DRAFT</h2><div class="fig-draft-team-years-grid">'+yearStats+'</div></section>'+
  features+
  '<section class="fig-draft-team-selections"><div class="fig-draft-team-section-title"><h2>ALL SELECTIONS</h2><small>'+scoped.length+' PICKS</small></div>'+
  '<div class="fig-draft-team-sort"><span>SORT</span>'+
   sorts.map(([key,label])=>'<button type="button" class="fig-draft-team-sort-btn'+(key==='gain'?' active':'')+'" data-sort="'+key+'">'+label+'</button>').join('')+'</div>'+
   gradeTabs+'<div id="figDraftTeamPickList" class="fig-draft-team-pick-list"></div></section>'+
  '</div>';
 const render=()=>{
  $$('.fig-draft-team-sort-btn').forEach(b=>{b.classList.toggle('active',b.dataset.sort===sort);b.setAttribute('aria-pressed',String(b.dataset.sort===sort));});
  $$('.fig-draft-team-filter').forEach(b=>{b.classList.toggle('active',b.dataset.grade===filter);b.setAttribute('aria-pressed',String(b.dataset.grade===filter));});
  const target=$('#figDraftTeamPickList');
  if(target)target.innerHTML=pickCards();
 };
 $$('.fig-draft-team-sort-btn').forEach(b=>{b.onclick=()=>{sort=b.dataset.sort;render();};});
 $$('.fig-draft-team-filter').forEach(b=>{b.onclick=()=>{filter=b.dataset.grade;render();};});
 render();
}

// Present stable team identities for draft-pick origins; preserve raw Sleeper labels in JSON.
function tradeArchiveAssetLabel(value){
 return String(value??'').replace(/\(orig\.\s*F(\d+)\)/gi,(_match,id)=>{
  const owner=OWNER_DISPLAY_BY_ID[Number(id)];
  return owner ? '(' + owner + "'s original pick)" : '(original franchise ' + id + ')';
 });
}
async function trades(){
 await load(['trades','tradeSides','tradeAssets','playerLog','draftAudit','raValues']);
 navActive('trades');
 if(typeof figTradeRatingModel!=='function'||typeof figTradeRatingsPage!=='function'){
  app.innerHTML=hero('TRADE INTELLIGENCE','TRADE RATINGS','Unable to load trade rating data. Reload the page.');
  return;
 }
 const model=figTradeRatingModel(DATA,{
  valuesReady:raReady(),
  playerValue:raPlayer,
  pickValue:raPickValuation,
  pickLabel:(label)=>tradeArchiveAssetLabel(label),
  name:displayOwnerName
 });
 app.innerHTML=hero('LEAGUE TRADE INTELLIGENCE','TRADE RATINGS',
  'Every manager. Every matchup. Ranked trade outcomes, with the assets and receipts behind each result.')+
  '<div id="tradeRatingsRoot"></div>';
 figTradeRatingsPage(model,{
  html:(id,content)=>{const target=document.getElementById(id);if(target)target.innerHTML=content;},
  el:selector=>$(selector),
  escape:esc,money,avatar:ownerAvatar,ownerLink
 });
}
async function dynastyValues(){
 await load(['raValues','currentRoster','currentPicks','draftPicks','standingsCareer']);navActive('dynasty');
 const explanation=`<p class="ra-explain">James-origin future picks: FIG round values · ${esc(raDate())} · ${raCredit()}</p>`;
 if(!raReady()){
  app.innerHTML=hero('CURRENT DYNASTY MARKET','ROSTER VALUES','')+section('LEAGUE RANKINGS',`<div class="ra-pending"><strong>Waiting for first RosterAudit update</strong><p>The GitHub Actions job will retrieve live values and populate this leaderboard after deployment. No values are fabricated.</p>${raCredit()}</div>`);
  return;
 }
 const teams=(DATA.standingsCareer||[]).map(x=>({id:+x.franchise_id,name:displayOwnerName(x.owner_name,x.franchise_id),...raTeamData(x.franchise_id)}))
   .sort((a,b)=>b.knownTotal-a.knownTotal||a.id-b.id);
 const html=`<div class="ra-rank-list">${teams.map((t,i)=>`<a class="ra-rank-team" href="#/team/${t.id}"><span class="ra-rank">${i+1}</span>${ownerAvatar(t.id,'ra-rank-photo')}<span class="ra-rank-name">${esc(t.name)}<small>${t.playersMatched}/${t.roster.length} players · ${t.picksMatched}/${t.picks.length} picks valued</small></span><span class="ra-rank-score"><strong>${money(t.knownTotal)}</strong><small>${t.allValued?'Total valued assets':'Known assets only'}</small></span></a>`).join('')}</div>`;
 app.innerHTML=hero('CURRENT DYNASTY MARKET','ROSTER VALUES','')+
    '<div class="dm-dynasty-shortcuts"><a href="#/stock-market"><b>DYNASTY STOCK MARKET</b><span>Franchise values and market history →</span></a>'+ 
    '<a href="#/dynasty-dominance"><b>DYNASTY DOMINANCE</b><span>Experimental six-year scoring outlook →</span></a>'+ 
    '</div>'+
   section('LEAGUE RANKINGS',explanation+html+``);
}

async function minigames(){
 await load(['league','trades','tradeSides','tradeAssets','draftPicks','draftAudit','transactions','weeklyRosters','raValues']);
 navActive('minigames');
 const difference=jamesHaydenTradeArchive('gap');
 app.innerHTML=hero('LEAGUE ARCADE','MINIGAMES','')+
 `<section class="mini-arcade"><div class="mini-arcade-list"><a href="#/minigames/trade-gap" class="mini-arcade-card active" aria-current="page"><span class="mini-arcade-icon">GAP</span><span><strong>TRADE GAP CHALLENGE</strong><small>THE JAMES–HAYDEN LINEUP GAME</small></span><b>PLAYING</b></a><div class="mini-arcade-card future"><span class="mini-arcade-icon">+</span><span><strong>MORE GAMES</strong><small>COMING SOON</small></span></div></div>${renderTradeGapGame(difference)}</section>`;
}


async function managerRatings(managerId){
 await load(['draftPicks','raValues','draftAudit','rosterSeason','leagueSettings',
  'trades','tradeSides','tradeAssets','playerLog','transactions','waiverNames']);
 navActive('');
 if(typeof figTradeRatingModel!=='function'||typeof figManagerRatingModel!=='function'){
  app.innerHTML=hero('LEAGUE MANAGER RATINGS','MANAGER RATINGS','Manager rating engine is unavailable. Reload the page.');
  return;
 }
 const trades=figTradeRatingModel(DATA,{
  valuesReady:raReady(),
  playerValue:raPlayer,
  pickValue:raPickValuation,
  pickLabel:tradeArchiveAssetLabel,
  name:displayOwnerName
 });
 const waivers=figWaiverHistoryModel(DATA,{names:OWNER_DISPLAY_BY_ID,valuesReady:raReady(),playerValue:raPlayer});
 const model=figManagerRatingModel(DATA,trades,{waiver:waivers,
  names:OWNER_DISPLAY_BY_ID,
  name:id=>displayOwnerName('',id),
  draftGrade:figDraftGrade,
  draftSummary:figDraftGradeSummary
 });
 const selected=Number(managerId);
 if(managerId&&!model.rows.some(r=>r.id===selected)){
  location.hash='#/manager-ratings';return;
 }
 app.innerHTML=hero('LEAGUE MANAGER RATINGS','MANAGER RATINGS','Drafts · trades · sit/start')+
  '<div id="managerRatingsRoot"></div>';
 figManagerRatingsPage(model,{
  html:(id,markup)=>{const target=document.getElementById(id);if(target)target.innerHTML=markup;},
  el:selector=>$(selector),
  escape:esc,money,avatar:ownerAvatar
 },managerId);
}

async function more(){
 navActive('');
 const items=[{icon:'♛',label:'HALL OF FAME',href:'#/hall-of-fame'},{icon:'⌕',label:'BOEKMUSE',href:'#/boekmuse'},...LEAGUE_MENU_ITEMS];
 app.innerHTML=hero('LEAGUE ARCHIVE','MORE','Explore league history, live dynasty values and every completed game.')+
 section('EXPLORE',`<div class="team-grid fig-more-grid">${items.map(item=>`<a class="team-card fig-more-item" href="${item.href}"><div class="avatar" aria-hidden="true">${item.icon}</div><div class="team-name">${item.label}</div><span class="fig-more-open" aria-hidden="true">OPEN →</span></a>`).join('')}</div>`);
}



async function teamSeason(teamId,year){
 await load(['games','teamSeasonMaster','standingsCareer','playerLog']);navActive('teams');
 const fid=+teamId,season=String(year);
 const team=(DATA.standingsCareer||[]).find(x=>+x.franchise_id===fid);
 const summary=(DATA.teamSeasonMaster||[]).find(x=>+x.franchise_id===fid&&String(x.season)===season);
 if(!team||!summary){app.innerHTML='<div class="empty">Season not found.</div>';return}
 const regular=(DATA.games||[]).filter(g=>g.game_type==='Regular Season'&&String(g.season)===season);
 const opponents=(DATA.standingsCareer||[]).filter(t=>+t.franchise_id!==fid).sort((a,b)=>+a.franchise_id-+b.franchise_id);
 // Team-season all-play follows the official regular-season-only data;
 // qualifying playoff weeks are an H2H-only exception.
 const matchups=opponents.map(t=>{
  const other=+t.franchise_id;
  const weeks=h2hAllPlayPair(regular,fid,other);
  const record=h2hRecord(weeks);
  return {other,name:displayOwnerName(t.owner_name,other),weeks,record};
 }).sort((a,b)=>b.record.pct-a.record.pct||b.record.wins-a.record.wins||a.other-b.other);
 const allplay=matchups.reduce((total,x)=>({wins:total.wins+x.record.wins,losses:total.losses+x.record.losses,ties:total.ties+x.record.ties}),{wins:0,losses:0,ties:0});
 const allplayTotal=allplay.wins+allplay.losses+allplay.ties;
 const allplayPct=allplayTotal?100*(allplay.wins+allplay.ties/2)/allplayTotal:0;
 const stats=[
  {label:'RECORD',value:`${summary.wins}–${summary.losses}${num(summary.ties)?'–'+summary.ties:''}`},
  {label:'WIN %',value:pct(summary.win_pct)},
  {label:'POINTS FOR',value:money(summary.points_for)},
  {label:'POINTS AGAINST',value:money(summary.points_against)},
  {label:'POINT DIFF',value:`${num(summary.point_differential)>0?'+':''}${money(summary.point_differential)}`},
  {label:'MAX PF',value:money(summary.max_pf)},
  {label:'AVG POINTS',value:money(summary.points_per_game)},
  {label:'ALL-PLAY',value:`${allplay.wins}–${allplay.losses}${allplay.ties?'–'+allplay.ties:''}`},
  {label:'ALL-PLAY WIN %',value:pct(allplayPct)},
  {label:'WEEKLY HIGHS',value:summary.weekly_high_scores??0},
  {label:'TOP-3 WEEKS',value:summary.weekly_top_3_finishes??0},
  {label:'REGULAR FINISH',value:summary.regular_season_finish?'#'+summary.regular_season_finish:'–'}
 ];
 const statsHtml=`<div class="fig-season-metrics">${stats.map(x=>`<div class="fig-season-metric"><span>${esc(x.label)}</span><strong>${esc(x.value)}</strong></div>`).join('')}</div>`;
 const pairCards=matchups.map(x=>{
  const r=x.record;
  const weekHtml=x.weeks.sort((a,b)=>a.week-b.week).map(w=>`<div class="fig-season-week"><span>W${w.week}</span><span>${money(w.a)}</span><span>${money(w.b)}</span><strong class="fig-season-outcome fig-season-${w.result.toLowerCase()}">${w.result}</strong></div>`).join('');
  return `<details class="fig-season-opponent">
    <summary>${ownerAvatar(x.other,'fig-season-opponent-avatar')}<span class="fig-season-opponent-name">${esc(x.name)}</span><strong>${h2hRecordText(r)}</strong><small>${pct(r.pct)}</small><span class="fig-season-chevron">⌄</span></summary>
    <div class="fig-season-opponent-detail"><p>${r.games} completed shared regular-season weeks. Scores from ${esc(displayOwnerName(team.owner_name,fid))} vs ${esc(x.name)}.</p>
    <div class="fig-season-week-head"><span>WEEK</span><span>US</span><span>THEM</span><span>W/L</span></div>
    ${weekHtml}
    <a class="fig-season-h2h-link" href="#/matchup/${fid}/${x.other}">VIEW CAREER RIVALRY →</a>
    </div>
  </details>`;
 }).join('');
 const games=(DATA.games||[]).filter(g=>String(g.season)===season&&(+g.franchise_1===fid||+g.franchise_2===fid)).sort((a,b)=>num(a.week)-num(b.week));
 const gameCards=games.map(g=>{
  const isFirst=+g.franchise_1===fid,opponent=isFirst?g.franchise_2:g.franchise_1,oppName=isFirst?g.owner_2:g.owner_1;
  const ours=isFirst?num(g.score_1):num(g.score_2),theirs=isFirst?num(g.score_2):num(g.score_1),result=ours>theirs?'W':ours<theirs?'L':'T';
  return `<a class="fig-season-game" href="#/game/${g.season}/${g.week}/${g.matchup_id}"><span class="fig-season-game-week">WEEK ${g.week}<small>${g.game_type==='Regular Season'?'REGULAR':'POSTSEASON'}</small></span>
   <span class="fig-season-game-opponent">${ownerAvatar(opponent,'fig-season-game-avatar')}<b>${esc(displayOwnerName(oppName,opponent))}</b></span>
   <span class="fig-season-game-final"><b class="fig-season-outcome fig-season-${result.toLowerCase()}">${result}</b><strong>${money(ours)} – ${money(theirs)}</strong></span>
   <span class="fig-season-game-arrow">→</span>
  </a>`;
 }).join('');
 const playerTotals=new Map();
 for(const log of DATA.playerLog||[]){
  if(+log.franchise_id!==fid||String(log.season)!==season)continue;
  const key=String(log.player_id),p=playerTotals.get(key)||{id:key,name:log.player_name,pos:log.position,starts:0,points:0};
  p.starts++;p.points+=num(log.starter_points);playerTotals.set(key,p);
 }
 const topPlayers=[...playerTotals.values()].sort((a,b)=>b.points-a.points).slice(0,5);
 const playerCards=topPlayers.map((p,i)=>`<a class="fig-season-player" href="#/player/${encodeURIComponent(p.id)}"><span class="fig-season-player-rank">${i+1}</span>${playerHeadshot(p.id,p.name)}<span class="fig-season-player-name"><b>${esc(p.name)}</b><small>${esc(p.pos)} · ${p.starts} STARTS</small></span><strong>${money(p.points)}<small>PTS</small></strong></a>`).join('');
 app.innerHTML=hero('TEAM SEASON',`${esc(displayOwnerName(team.owner_name,fid))} • ${esc(season)}`,`${summary.season_complete?'COMPLETED SEASON':'SEASON IN PROGRESS'} · #${summary.regular_season_finish||'–'} REGULAR-SEASON FINISH`)+
  `<div class="fig-season-back"><a href="#/team/${fid}">← BACK TO TEAM PROFILE</a></div>`+
  section('SEASON AT A GLANCE',statsHtml,'Official regular-season statistics. Playoffs appear in the game log below.')+
  section('ALL-PLAY VS EVERY TEAM',`<div class="fig-season-opponents">${pairCards}</div>`,'Regular season only')+
  section('SEASON SCORING LEADERS',`<div class="fig-season-players">${playerCards||'<div class="empty">No finished starts yet.</div>'}</div>`,'')+
  section('EVERY GAME',`<div class="fig-season-games">${gameCards||'<div class="empty">No completed games yet.</div>'}</div>`,'');
}
async function gameDetail(season,week,matchup){
 await load(['allGames','weeklyRosters']);navActive('');
 const sameId=(a,b)=>{
  const an=Number(a),bn=Number(b);
  return Number.isFinite(an)&&Number.isFinite(bn)?an===bn:String(a??'').replace(/\\.0+$/,'')===String(b??'').replace(/\\.0+$/,'');
 };
 const g=(DATA.allGames||[]).find(x=>String(x.season)===String(season)&&String(x.week)===String(week)&&sameId(x.matchup_id,matchup));
 if(!g){app.innerHTML='<div class="empty">Game not found.</div>';return}
 const roster=id=>(DATA.weeklyRosters||[]).filter(x=>String(x.season)===String(season)&&String(x.week)===String(week)&&+x.franchise_id===+id);
 const starters=rows=>{
  const counts={},order={QB:1,RB:2,WR:3,TE:4,FLEX:5,SUPER_FLEX:6,K:7,DEF:8};
  return rows.filter(x=>x.starter_status==='Starter').sort((a,b)=>(order[a.lineup_slot]||99)-(order[b.lineup_slot]||99)||String(a.player_name).localeCompare(String(b.player_name)))
   .map(x=>{const slot=String(x.lineup_slot||x.position||'FLEX').toUpperCase();
    counts[slot]=(counts[slot]||0)+1;
    const label=slot==='RB'||slot==='WR'||slot==='TE'||slot==='FLEX'||slot==='QB'&&counts[slot]>1?slot+(counts[slot]):slot==='SUPER_FLEX'?'SFLX':slot;
    return {...x,_slot:label};
   });
 };
 const left=roster(g.franchise_1),right=roster(g.franchise_2),a=starters(left),b=starters(right);
 const bench=rows=>rows.filter(x=>x.starter_status!=='Starter'&&num(x.fantasy_points)>0).sort((a,b)=>num(b.fantasy_points)-num(a.fantasy_points)||String(a.position).localeCompare(String(b.position)));
 const benA=bench(left),benB=bench(right);
 const slotOrder=slot=>{
  const x=String(slot).replace(/\d+$/,'');
  const rank={QB:1,RB:2,WR:3,TE:4,FLEX:5,SFLX:6,K:7,DEF:8};
  return (rank[x]||99)*100+(Number(String(slot).match(/\d+$/)?.[0])||0);
 };
 const slots=[...new Set([...a,...b].map(x=>x._slot))].sort((x,y)=>slotOrder(x)-slotOrder(y)||x.localeCompare(y));
 const fmtPlayer=(x,side='left')=>{
  if(!x)return '<div class="fig-lineup-empty">–</div>';
  const pts=Number(x.fantasy_points||0);
  return `<a href="#/player/${encodeURIComponent(x.player_id)}" class="fig-lineup-player fig-lineup-${side}">
    ${playerHeadshot(x.player_id,x.player_name,'fig-lineup-headshot')}
    <span class="fig-lineup-player-info"><b>${esc(x.player_name||x.player_id)}</b><small>${esc(x.position||x.lineup_slot||'')}</small></span>
    <strong class="fig-lineup-points">${money(pts)}</strong>
   </a>`;
 };
 const lineups=slots.map(slot=>`<div class="fig-lineup-pair">
  ${fmtPlayer(a.find(x=>x._slot===slot),'left')}
  <span class="fig-lineup-slot">${esc(slot)}</span>
  ${fmtPlayer(b.find(x=>x._slot===slot),'right')}
 </div>`).join('');
 const benchColumn=(rows,id)=>`<div class="fig-lineup-bench-team">
  <div class="fig-lineup-bench-team-title">${ownerAvatar(id,'fig-lineup-bench-avatar')}<span>${esc(displayOwnerName('',id))} · ${rows.length}</span></div>
  ${rows.map(x=>`<div class="fig-lineup-bench-entry"><span class="fig-lineup-bench-slot">${esc(x.lineup_slot||'BN')}</span>${fmtPlayer(x)}</div>`).join('')||'<div class="fig-lineup-bench-empty">No bench players above 0 points</div>'}
 </div>`;
 const startA=a.reduce((sum,x)=>sum+num(x.fantasy_points),0),startB=b.reduce((sum,x)=>sum+num(x.fantasy_points),0);
 const margin=Math.abs(num(g.score_1)-num(g.score_2));
 const winner=num(g.score_1)===num(g.score_2)?'TIE':esc(displayOwnerName(g.winner_name,g.winner_franchise_id))+' WON BY '+money(margin);
 app.innerHTML=hero(`${esc(season)} · WEEK ${esc(week)}`,'MATCHUP LINEUPS',`${esc(g.game_type)} · FINAL · ${winner}`)+
  `<section class="section fig-lineup-page">
   <div class="fig-lineup-scoreboard">
     <a href="#/team/${g.franchise_1}" class="fig-lineup-team">${ownerAvatar(g.franchise_1,'fig-lineup-owner-avatar')}<span>${esc(displayOwnerName(g.owner_1,g.franchise_1))}</span><strong>${money(g.score_1)}</strong></a>
     <span class="fig-lineup-final">FINAL</span>
     <a href="#/team/${g.franchise_2}" class="fig-lineup-team">${ownerAvatar(g.franchise_2,'fig-lineup-owner-avatar')}<span>${esc(displayOwnerName(g.owner_2,g.franchise_2))}</span><strong>${money(g.score_2)}</strong></a>
   </div>
   <div class="fig-lineup-section-head"><h2>STARTING LINEUPS</h2><span>PLAYER vs PLAYER · BY SLOT</span></div>
   <div class="fig-lineup-summary"><div><b>${a.length} STARTERS</b><strong>${money(startA)} PTS</strong></div><span>VS</span><div><b>${b.length} STARTERS</b><strong>${money(startB)} PTS</strong></div></div>
   <p class="fig-lineup-guide">Starters are compared side by side in corresponding lineup slots. Only bench players who scored above 0 points appear below.</p>
   <div class="fig-lineup-comparison">
    <div class="fig-lineup-side-label"><span>${esc(displayOwnerName(g.owner_1,g.franchise_1))}</span><span>POSITION</span><span>${esc(displayOwnerName(g.owner_2,g.franchise_2))}</span></div>
    ${lineups||'<div class="fig-lineup-bench-empty">Starter details unavailable for this matchup.</div>'}
   </div>
   <div class="fig-lineup-section-head fig-lineup-bench-heading"><h2>BENCH SCORERS</h2><span>ONLY PLAYERS ABOVE 0 POINTS</span></div>
   <div class="fig-lineup-bench-grid">${benchColumn(benA,g.franchise_1)}${benchColumn(benB,g.franchise_2)}</div>
  </section>`;
}
async function singleSeasonRecords(categoryEnc){
 await load(['leagueSettings','singleSeasonRecords','teamSeasonMaster','playerLog','standingsCareer']);navActive('records');
 const completeSeasons=finalRecordSeasons();
 const all=DATA.singleSeasonRecords.filter(x=>figRecordAllowed(x.franchise_id)&&!redundantScoreAverageRecord(x)&&!excludedSingleSeasonRecord(x)&&completeSeasons.has(String(x.season))&&num(x.value)!==0&&!['games_100'].includes(String(x.metric||''))&&!/100\+ point games/i.test(String(x.record_category||''))).concat(singleSeasonBombRows().filter(x=>figRecordAllowed(x.franchise_id)&&num(x.value)!==0));
 const categories=[...new Set(all.map(x=>x.record_category))].sort();
 const selected=categoryEnc?decodeURIComponent(categoryEnc):null;
 if(selected){
   const data=all.filter(x=>x.record_category===selected).sort((a,b)=>num(b.value)-num(a.value)||num(b.season)-num(a.season));
   const valueCounts={};data.forEach(x=>valueCounts[String(x.value)]=(valueCounts[String(x.value)]||0)+1);let prevVal=null,compRank=0;const rows=data.map((x,i)=>{if(prevVal===null||!sameRecordValue(x.value,prevVal))compRank=i+1;prevVal=x.value;const tied=valueCounts[String(x.value)]>1;const href=`#/breakdown/season/${encodeURIComponent(selected)}/${x.franchise_id}/${x.season}`;return{rank:tiedRankLabel(compRank,tied),team:ownerLink(x.owner_name,x.franchise_id,href),season:x.season,value:typeof x.value==='number'?money(x.value):esc(x.value),_href:href,_sort:{rank:compRank,team:displayOwnerName(x.owner_name,x.franchise_id),season:num(x.season),value:num(x.value)}}});
   app.innerHTML=hero('SINGLE-SEASON RECORD',esc(selected),'Every franchise-season ranked across league history.')+figRecordToggleHtml()+section('FULL HISTORY',sortableTable([{label:'#',key:'rank'},{label:'TEAM',key:'team'},{label:'SEASON',key:'season'},{label:'VALUE',key:'value'}],rows));figWireRecordToggles();
   return;
 }
 const cards=categories.map(cat=>{const rs=all.filter(x=>x.record_category===cat).sort((a,b)=>num(b.value)-num(a.value)||num(b.season)-num(a.season));const top=rs[0];const ties=rs.filter(x=>sameRecordValue(x.value,top.value));const sameSeason=ties.every(x=>String(x.season)===String(top.season));return `<a class="record-index-card" href="#/singleseasons/${encodeURIComponent(cat)}"><div class="record-index-label">${esc(cat)}</div><div class="record-index-value">${typeof top.value==='number'?money(top.value):esc(top.value)}</div><div class="record-index-holder">${sameSeason?`${ties.map(x=>ownerName(x.owner_name,x.franchise_id)).join(' / ')} • ${top.season}`:ties.map(x=>`${ownerName(x.owner_name,x.franchise_id)} • ${x.season}`).join(' / ')}</div></a>`}).join('');
 app.innerHTML=hero('SEASON RECORD BOOK','SINGLE-SEASON RECORDS','The best individual team seasons in league history, including all-play and Max PF.')+figRecordToggleHtml()+section('CATEGORIES',`<div class="record-index-grid">${cards}</div>`);
 figWireRecordToggles();
}

async function specialRecord(kind,viewEnc){
 await load(['games','standingsSeasons','standingsCareer']);navActive('records');
 const requestedView=decodeURIComponent(viewEnc||'Regular Season');
 const view=requestedView==='Playoffs'?'Playoffs':'Regular Season';
 // The Regular Season highest-scoring-week leaderboard is the single exception:
 // it ranks ALL completed scores including playoffs. Other views stay scoped.
 const allGamesHighest=kind==='teamweeks'&&view==='Regular Season';
 const viewGames=DATA.games.filter(g=>allGamesHighest||(view==='Regular Season'?g.game_type==='Regular Season':g.game_type!=='Regular Season'));
 const viewLabel=allGamesHighest?'ALL GAMES · REGULAR SEASON + PLAYOFFS':view.toUpperCase();
 if(kind==='teamweeks'||kind==='teamweeks-low'){
  const rows=[];
  viewGames.forEach(g=>{
    if(figRecordAllowed(g.franchise_1))rows.push({team:ownerLink(g.owner_1,g.franchise_1,`#/game/${g.season}/${g.week}/${g.matchup_id}`),score:money(g.score_1),season:g.season,week:g.week,type:g.game_type,_href:`#/game/${g.season}/${g.week}/${g.matchup_id}`,_sort:{team:displayOwnerName(g.owner_1,g.franchise_1),score:num(g.score_1),season:num(g.season),week:num(g.week),type:g.game_type}});
    if(figRecordAllowed(g.franchise_2))rows.push({team:ownerLink(g.owner_2,g.franchise_2,`#/game/${g.season}/${g.week}/${g.matchup_id}`),score:money(g.score_2),season:g.season,week:g.week,type:g.game_type,_href:`#/game/${g.season}/${g.week}/${g.matchup_id}`,_sort:{team:displayOwnerName(g.owner_2,g.franchise_2),score:num(g.score_2),season:num(g.season),week:num(g.week),type:g.game_type}});
  });
  const low=kind==='teamweeks-low';
  rows.sort((a,b)=>low?a._sort.score-b._sort.score:b._sort.score-a._sort.score);
  const headers=[{label:'#',key:'rank'},{label:'TEAM',key:'team'},{label:'POINTS',key:'score'},{label:'SEASON',key:'season'},{label:'WEEK',key:'week'},{label:'TYPE',key:'type'}];
  const makeRow=(x,i)=>({...x,rank:i+1,_sort:{...x._sort,rank:i+1}});
  app.innerHTML=hero('RECORD HISTORY',low?'LOWEST SCORING WEEKS':'HIGHEST SCORING WEEKS',`${viewLabel} • every qualifying team-week ranked ${low?'from lowest to highest':'from highest to lowest'}.`)+figRecordToggleHtml()+
   section('FULL HISTORY',pagedWeekHistory(headers,rows,makeRow,{label:'team weeks',initialDescending:!low,sortKey:'score'}));
  figWireRecordToggles();return;
 }
 if(kind==='seasons'){const data=DATA.standingsSeasons.filter(x=>figRecordAllowed(x.franchise_id)&&(x.season_complete===true||String(x.season_complete).toLowerCase()==='true')).sort((a,b)=>num(b.points_for)-num(a.points_for));const rows=data.map((x,i)=>({rank:i+1,team:ownerLink(x.owner_name,x.franchise_id,`#/teamseason/${x.franchise_id}/${x.season}`),points:money(x.points_for),season:x.season,w:x.wins,l:x.losses,avg:money(num(x.points_for)/Math.max(1,num(x.games))),_href:`#/teamseason/${x.franchise_id}/${x.season}`,_sort:{rank:i+1,team:displayOwnerName(x.owner_name,x.franchise_id),points:num(x.points_for),season:num(x.season),w:num(x.wins),l:num(x.losses),avg:num(x.points_for)/Math.max(1,num(x.games))}}));app.innerHTML=hero('SEASON RECORD','BEST SCORING SEASONS','Completed 14-game regular seasons ranked by points scored.')+figRecordToggleHtml()+section('FULL HISTORY',sortableTable([{label:'#',key:'rank'},{label:'TEAM',key:'team'},{label:'POINTS',key:'points'},{label:'SEASON',key:'season'},{label:'W',key:'w'},{label:'L',key:'l'},{label:'PPG',key:'avg'}],rows));figWireRecordToggles();return}
 const perf=[];viewGames.forEach(g=>{perf.push({season:String(g.season),week:num(g.week),id:+g.franchise_1,owner:g.owner_1,score:num(g.score_1)});perf.push({season:String(g.season),week:num(g.week),id:+g.franchise_2,owner:g.owner_2,score:num(g.score_2)})});const groups={};perf.forEach(x=>(groups[`${x.season}-${x.week}`]??=[]).push(x));const out={};DATA.standingsCareer.forEach(x=>out[+x.franchise_id]={id:+x.franchise_id,owner:x.owner_name,high:0,top3:0});Object.values(groups).forEach(rows=>{rows.sort((a,b)=>b.score-a.score);rows.forEach((x,i)=>{if(i===0&&out[x.id])out[x.id].high++;if(i<3&&out[x.id])out[x.id].top3++})});const metric=kind==='highscores'?'high':'top3',title=kind==='highscores'?'WEEKLY HIGH SCORES':'TOP-3 WEEKLY SCORES';const ranked=Object.values(out).filter(x=>figRecordAllowed(x.id)).sort((a,b)=>b[metric]-a[metric]);const counts={};ranked.forEach(x=>counts[String(x[metric])]=(counts[String(x[metric])]||0)+1);let prev=null,rank=0;const rows=ranked.map((x,i)=>{if(prev===null||x[metric]!==prev)rank=i+1;prev=x[metric];const href=`#/breakdown/weekly/${encodeURIComponent(kind)}/${encodeURIComponent(view)}/${x.id}`;return{rank:tiedRankLabel(rank,counts[String(x[metric])]>1),team:ownerLink(x.owner,x.id,href),value:x[metric],_href:href,_sort:{rank,team:displayOwnerName(x.owner,x.id),value:x[metric]}}});app.innerHTML=hero('WEEKLY PERFORMANCE RECORD',title,`${viewLabel} • qualifying weeks only.`)+figRecordToggleHtml()+section('FULL HISTORY',sortableTable([{label:'#',key:'rank'},{label:'TEAM',key:'team'},{label:'COUNT',key:'value'}],rows));figWireRecordToggles();
}


function gamesForFranchise(fid,view='All-Time Combined',season=null){
 const out=[];
 (DATA.games||[]).forEach(g=>{
  if(season!==null&&String(g.season)!==String(season))return;
  if(view==='Regular Season'&&g.game_type!=='Regular Season')return;
  if(view==='Playoffs'&&g.game_type==='Regular Season')return;
  const is1=+g.franchise_1===+fid,is2=+g.franchise_2===+fid;if(!is1&&!is2)return;
  const pf=num(is1?g.score_1:g.score_2),pa=num(is1?g.score_2:g.score_1),oppId=+(is1?g.franchise_2:g.franchise_1),opp=is1?g.owner_2:g.owner_1;
  out.push({season:g.season,week:g.week,type:g.game_type,pf,pa,diff:pf-pa,result:pf>pa?'W':pf<pa?'L':'T',oppId,opp,matchup_id:g.matchup_id});
 });
 return out.sort((a,b)=>num(a.season)-num(b.season)||num(a.week)-num(b.week));
}
function bombMatch(label,score){const p=num(score);if(label==='5 BOMBS')return p>=0&&p<10;if(label==='20 BOMBS')return p>=20&&p<30;if(label==='30 BOMBS')return p>=30&&p<40;if(label==='40 BOMBS')return p>=40&&p<50;if(label==='50 BOMBS')return p>=50;return false}
function figArchivedGameForPlayerWeek(season,week,fid){
 return (DATA.games||[]).find(g=>String(g.season)===String(season)&&num(g.week)===num(week)&&
  (+g.franchise_1===+fid||+g.franchise_2===+fid))||null;
}
function figArchivedGameLink(season,week,fid,label='VIEW GAME →'){
 const game=figArchivedGameForPlayerWeek(season,week,fid);
 return game?`<a class="fig-record-open" href="#/game/${game.season}/${game.week}/${game.matchup_id}">${esc(label)}</a>`:'–';
}
function figWeeklyRecordEntries(weeklyRanks,games,fid,high,season=null){
 const matchupByWeek=new Map();
 (games||[]).filter(g=>g.game_type==='Regular Season').forEach(g=>{
  for(const id of [+g.franchise_1,+g.franchise_2]){
   if(id===+fid)matchupByWeek.set(String(g.season)+'|'+String(g.week),g);
  }
 });
 return (weeklyRanks||[]).filter(x=>+x.franchise_id===+fid&&
   (season===null||String(x.season)===String(season))&&
   (high?x.weekly_high_score===true||String(x.weekly_high_score).toLowerCase()==='true':
    x.weekly_top_3===true||String(x.weekly_top_3).toLowerCase()==='true'))
  .sort((a,b)=>num(a.season)-num(b.season)||num(a.week)-num(b.week))
  .map(x=>({...x,matchup:matchupByWeek.get(String(x.season)+'|'+String(x.week))||null}));
}
function figWeeklyRecordHistory(fid,high,season=null){
 const entries=figWeeklyRecordEntries(DATA.weeklyRanks,DATA.games,fid,high,season);
 const rows=entries.map((x,i)=>{
  const g=x.matchup,first=g&&+g.franchise_1===+fid,oppId=g?+(first?g.franchise_2:g.franchise_1):null;
  const oppName=g?(first?g.owner_2:g.owner_1):'';
  const href=g?`#/game/${g.season}/${g.week}/${g.matchup_id}`:null;
  return {n:i+1,season:x.season,week:`W${x.week}`,score:money(x.points_for),
   rank:'#'+x.weekly_score_rank,
   opponent:oppId?ownerLink(oppName,oppId):'–',
   open:href?`<a class="fig-record-open" href="${esc(href)}">VIEW GAME →</a>`:'–',
   _href:href,
   _sort:{n:i+1,season:num(x.season),week:num(x.week),score:num(x.points_for),
    rank:num(x.weekly_score_rank),opponent:oppName}};
 });
 const headers=[{label:'#',key:'n'},{label:'SEASON',key:'season'},
  {label:'WEEK',key:'week'},{label:'POINTS',key:'score'},
  {label:'LEAGUE RANK',key:'rank'},{label:'OPPONENT',key:'opponent'},{label:'',key:'open'}];
 return {count:entries.length,html:sortableTable(headers,rows)};
}
function gameRowsTable(games){return games.map((g,i)=>({n:i+1,season:g.season,week:g.week,opp:ownerLink(g.opp,g.oppId),pf:money(g.pf),pa:money(g.pa),diff:`${g.diff>=0?'+':''}${money(g.diff)}`,result:g.result,type:g.type,open:`<a class="btn-lite" href="#/game/${g.season}/${g.week}/${g.matchup_id}">OPEN</a>`,_href:`#/game/${g.season}/${g.week}/${g.matchup_id}`,_sort:{n:i+1,season:num(g.season),week:num(g.week),opp:displayOwnerName(g.opp,g.oppId),pf:g.pf,pa:g.pa,diff:g.diff,result:g.result,type:g.type}}))}
async function breakdown(kind,...parts){
 navActive('records');
 if(kind==='season'){
  await load(['leagueSettings','singleSeasonRecords','teamSeasonMaster','playerLog','games','weeklyRanks','standingsCareer']);
  const category=decodeURIComponent(parts[0]||''),fid=+parts[1],season=parts[2];const owner=displayOwnerName('',fid);
  if(/^(5|20|30|40|50) BOMBS$/.test(category)){
   const logs=(DATA.playerLog||[]).filter(x=>+x.franchise_id===fid&&String(x.season)===String(season)&&x.game_type==='Regular Season'&&bombMatch(category,x.starter_points)).sort((a,b)=>num(a.week)-num(b.week)||num(b.starter_points)-num(a.starter_points));
   const rows=logs.map((x,i)=>({n:i+1,player:`${playerLink(x.player_id,x.player_name)}`,pos:`<span class="pos">${esc(x.position)}</span>`,week:x.week,points:money(x.starter_points),open:figArchivedGameLink(x.season,x.week,x.franchise_id),_href:(()=>{const game=figArchivedGameForPlayerWeek(x.season,x.week,x.franchise_id);return game?`#/game/${game.season}/${game.week}/${game.matchup_id}`:null})(),_sort:{n:i+1,player:x.player_name,pos:x.position,week:num(x.week),points:num(x.starter_points)}}));
   app.innerHTML=hero('RECORD BREAKDOWN',`${esc(owner)} • ${season} ${esc(category)}`,`${logs.length} qualifying starter performances make up this record.`)+section('EVERY QUALIFYING PERFORMANCE',sortableTable([{label:'#',key:'n'},{label:'PLAYER',key:'player'},{label:'POS',key:'pos'},{label:'WEEK',key:'week'},{label:'POINTS',key:'points'},{label:'',key:'open'}],rows));return;
  }
  if(category==='Weekly High Scores'||category==='Weekly Top-3 Finishes'){
   const history=figWeeklyRecordHistory(fid,category==='Weekly High Scores',season);
   app.innerHTML=hero('RECORD BREAKDOWN',`${esc(owner)} • ${season} ${esc(category)}`,`${history.count} qualifying regular-season weeks. Select a week to view the matchup and lineups.`)+
    section('EVERY QUALIFYING WEEK',history.html);return;
  }
  // Milestone record links show qualifying games rather than the entire season.
  const milestone=category.match(/^(150|175|200|225|250)\+ Point Games$/);
  if(milestone||category==='Highest Weekly Score'){
   const all=gamesForFranchise(fid,'Regular Season',season),threshold=milestone?Number(milestone[1]):null;
   const maximum=Math.max(0,...all.map(x=>x.pf));
   const qualifying=all.filter(x=>threshold===null?Math.abs(x.pf-maximum)<0.000001:x.pf>=threshold);
   app.innerHTML=hero('RECORD BREAKDOWN',esc(owner)+' • '+season+' '+esc(category),
    threshold===null?'Highest-scoring game of this regular season.':qualifying.length+' qualifying regular-season games.')+
    section('QUALIFYING GAMES',sortableTable([{label:'#',key:'n'},{label:'SEASON',key:'season'},{label:'WEEK',key:'week'},{label:'OPPONENT',key:'opp'},{label:'PF',key:'pf'},{label:'PA',key:'pa'},{label:'DIFF',key:'diff'},{label:'RESULT',key:'result'},{label:'',key:'open'}],gameRowsTable(qualifying)));
   return;
  }
  const games=gamesForFranchise(fid,'Regular Season',season);const seasonRow=(DATA.teamSeasonMaster||[]).find(x=>+x.franchise_id===fid&&String(x.season)===String(season));
  const metricRow=(DATA.singleSeasonRecords||[]).find(x=>x.record_category===category&&+x.franchise_id===fid&&String(x.season)===String(season));
  const summary=metricRow?`Official value: ${money(metricRow.value)}.`:'';
  app.innerHTML=hero('RECORD BREAKDOWN',`${esc(owner)} • ${season} ${esc(category)}`,`${summary} Weekly team results used to build the season are below.`)+section('SEASON GAME-BY-GAME',sortableTable([{label:'#',key:'n'},{label:'SEASON',key:'season'},{label:'WEEK',key:'week'},{label:'OPPONENT',key:'opp'},{label:'PF',key:'pf'},{label:'PA',key:'pa'},{label:'DIFF',key:'diff'},{label:'RESULT',key:'result'},{label:'',key:'open'}],gameRowsTable(games)));
  if(category==='Max PF'&&seasonRow){app.innerHTML+=section('MAX PF NOTE',`<div class="empty">Sleeper stores the official season Max PF as <strong>${money(seasonRow.max_pf)}</strong>. The weekly game log above gives the season context; the site does not invent per-week potential-points splits that Sleeper did not preserve in this archive.</div>`)}
  return;
 }
 if(kind==='streak'){
  await load(['games','standingsCareer','websiteStreaks','weeklyRanks']);const type=decodeURIComponent(parts[0]||''),mode=decodeURIComponent(parts[1]||'Career Games'),fid=+parts[2],ss=+parts[3],sw=+parts[4],es=+parts[5],ew=+parts[6];const owner=displayOwnerName('',fid);
  const entry=(DATA.websiteStreaks||[]).find(s=>+s.franchise_id===fid&&s.streak_type===type&&s.streak_mode===mode&&+s.start_season===ss&&+s.start_week===sw&&+s.end_season===es&&+s.end_week===ew);
  const isActive=entry&&(entry.active===true||String(entry.active).toLowerCase()==='true');
  const medianStreak=type==='Above Median'||type==='Below Median';
  const scoringStreak=medianStreak||type==='Weekly High Score'||type==='Top-3 Scoring Weeks';
  const rankedWeeks=new Map(),medianByWeek=new Map();
  if(medianStreak){
   const scoresByWeek=new Map();
   (DATA.weeklyRanks||[]).forEach(x=>{
    const key=String(x.season)+'|'+String(x.week);
    if(!scoresByWeek.has(key))scoresByWeek.set(key,[]);
    scoresByWeek.get(key).push(num(x.points_for));
   });
   scoresByWeek.forEach((scores,key)=>{
    if(scores.length!==10)return;
    scores.sort((a,b)=>a-b);
    medianByWeek.set(key,(scores[4]+scores[5])/2);
   });
  }
  if(scoringStreak){
   (DATA.weeklyRanks||[]).filter(x=>+x.franchise_id===fid).forEach(x=>{
    const key=String(x.season)+'|'+String(x.week);
    const median=medianByWeek.get(key);
    const meets=type==='Weekly High Score'?
     (x.weekly_high_score===true||String(x.weekly_high_score).toLowerCase()==='true'):
     type==='Top-3 Scoring Weeks'?
     (x.weekly_top_3===true||String(x.weekly_top_3).toLowerCase()==='true'):
     type==='Above Median'?median!==undefined&&num(x.points_for)>median:
     median!==undefined&&num(x.points_for)<median;
    if(meets)rankedWeeks.set(key,Number(x.weekly_score_rank));
   });
  }
  const all=gamesForFranchise(fid,scoringStreak?'Regular Season':mode==='Regular Season'?'Regular Season':mode==='Playoffs'?'Playoffs':'All-Time Combined').filter(g=>{
   const k=num(g.season)*100+num(g.week);
   return k>=ss*100+sw&&k<=es*100+ew&&(!scoringStreak||rankedWeeks.has(String(g.season)+'|'+String(g.week)));
  }).sort((a,b)=>num(a.season)-num(b.season)||num(a.week)-num(b.week));
  const gameCards=all.map((g,i)=>`<a class="fig-rd-streak-row" href="#/game/${g.season}/${g.week}/${g.matchup_id}" aria-label="View ${g.season} week ${g.week} versus ${esc(displayOwnerName(g.opp,g.oppId))} game and lineups">
    <span class="fig-rd-streak-number">${i+1}</span>
    <span class="fig-rd-streak-week"><strong>${g.season} · WEEK ${g.week}</strong><small>${medianStreak?'MEDIAN '+money(medianByWeek.get(String(g.season)+'|'+String(g.week))):scoringStreak?'LEAGUE #'+rankedWeeks.get(String(g.season)+'|'+String(g.week)):g.type==='Regular Season'?'REGULAR SEASON':'PLAYOFFS'}</small></span>
    <span class="fig-rd-streak-opponent">${ownerAvatar(g.oppId,'fig-rd-streak-avatar')}<span>VS <b>${esc(displayOwnerName(g.opp,g.oppId))}</b></span></span>
    <span class="fig-rd-streak-result"><strong>${money(g.pf)} – ${money(g.pa)}</strong><em class="fig-rd-result-${g.result.toLowerCase()}">${g.result}</em></span>
    <span class="fig-rd-streak-arrow" aria-hidden="true">›</span>
   </a>`).join('');
  app.innerHTML=hero(isActive?'ACTIVE STREAK':'STREAK BREAKDOWN',`${esc(owner)} • ${esc(type)}`,`${esc(mode)} • ${ss} W${sw} through ${es} W${ew} • ${all.length} qualifying completed games.`)+
   section('EVERY GAME IN THE STREAK',`<div class="fig-streak-games">${gameCards||'<div class="empty">No qualifying games found.</div>'}</div>`,'In playing order · select any matchup to see its starting lineups and bench.');return;
 }
 if(kind==='teamrecord'){
  await load(['records','playerLog','games','standingsCareer']);const category=decodeURIComponent(parts[0]||''),requestedView=decodeURIComponent(parts[1]||'Regular Season'),view=requestedView==='Playoffs'?'Playoffs':'Regular Season',fid=+parts[2],owner=displayOwnerName('',fid);
  if(/^(5|20|30|40|50) BOMBS$/.test(category)){
   const logs=(DATA.playerLog||[]).filter(x=>+x.franchise_id===fid&&(view==='All-Time Combined'||(view==='Regular Season'&&x.game_type==='Regular Season')||(view==='Playoffs'&&x.game_type!=='Regular Season'))&&bombMatch(category,x.starter_points)).sort((a,b)=>num(a.season)-num(b.season)||num(a.week)-num(b.week)||num(b.starter_points)-num(a.starter_points));
   const rows=logs.map((x,i)=>({n:i+1,player:`${playerLink(x.player_id,x.player_name)}`,pos:`<span class="pos">${esc(x.position)}</span>`,season:x.season,week:x.week,points:money(x.starter_points),type:x.game_type,open:figArchivedGameLink(x.season,x.week,x.franchise_id),_href:(()=>{const game=figArchivedGameForPlayerWeek(x.season,x.week,x.franchise_id);return game?`#/game/${game.season}/${game.week}/${game.matchup_id}`:null})(),_sort:{n:i+1,player:x.player_name,pos:x.position,season:num(x.season),week:num(x.week),points:num(x.starter_points),type:x.game_type}}));
   app.innerHTML=hero('RECORD BREAKDOWN',`${esc(owner)} • ${esc(category)}`,`${esc(view)} • ${logs.length} qualifying player performances.`)+section('EVERY QUALIFYING PERFORMANCE',sortableTable([{label:'#',key:'n'},{label:'PLAYER',key:'player'},{label:'POS',key:'pos'},{label:'SEASON',key:'season'},{label:'WEEK',key:'week'},{label:'POINTS',key:'points'},{label:'TYPE',key:'type'},{label:'',key:'open'}],rows));return;
  }
  if(category==='Total All-Play Wins'){
   const weeks=new Map();
   // All-Play is defined on completed regular-season team scores only.
   (DATA.games||[]).filter(g=>g.game_type==='Regular Season').forEach(g=>{
    const key=`${g.season}-${g.week}`;
    if(!weeks.has(key))weeks.set(key,[]);
    const scores=weeks.get(key);
    scores.push({franchise_id:+g.franchise_1,score:num(g.score_1),season:g.season,week:+g.week});
    scores.push({franchise_id:+g.franchise_2,score:num(g.score_2),season:g.season,week:+g.week});
   });
   const weekly=[];
   for(const scores of weeks.values()){
    const team=scores.find(x=>x.franchise_id===fid);
    if(!team)continue;
    const others=scores.filter(x=>x.franchise_id!==fid);
    weekly.push({season:team.season,week:team.week,points:team.score,
     wins:others.filter(x=>team.score>x.score).length,
     losses:others.filter(x=>team.score<x.score).length,
     ties:others.filter(x=>team.score===x.score).length});
   }
   weekly.sort((a,b)=>num(a.season)-num(b.season)||a.week-b.week);
   const total=weekly.reduce((sum,w)=>sum+w.wins,0);
   const rows=weekly.map((w,i)=>({n:i+1,season:w.season,week:w.week,points:money(w.points),wins:w.wins,losses:w.losses,ties:w.ties,
    _sort:{n:i+1,season:num(w.season),week:w.week,points:w.points,wins:w.wins,losses:w.losses,ties:w.ties}}));
   app.innerHTML=hero('RECORD BREAKDOWN',`${esc(owner)} • TOTAL ALL-PLAY WINS`,`${money(total)} total regular-season All-Play wins.`)
    +section(`WEEK-BY-WEEK ALL-PLAY · ${money(total)} WINS`,sortableTable([
      {label:'#',key:'n'},{label:'SEASON',key:'season'},{label:'WEEK',key:'week'},
      {label:'POINTS',key:'points'},{label:'WINS',key:'wins'},
      {label:'LOSSES',key:'losses'},{label:'TIES',key:'ties'}],rows));
   return;
  }
  let games=gamesForFranchise(fid,view);
  // Record breakdowns should show only the games that actually make up
  // count-based records, not the franchise's entire history.
  const thresholdMatch=category.match(/(?:Career\s+)?(\d+)\+ Point Games/i);
  if(thresholdMatch){
   const threshold=+thresholdMatch[1];
   games=games.filter(g=>num(g.pf)>=threshold);
  }else if(/(?:Career\s+)?Wins$/i.test(category)){
   games=games.filter(g=>String(g.result).toUpperCase()==='W');
  }else if(/(?:Career\s+)?Losses$/i.test(category)){
   games=games.filter(g=>String(g.result).toUpperCase()==='L');
  }
  const countBased=!!thresholdMatch||/(?:Career\s+)?Wins$/i.test(category)||/(?:Career\s+)?Losses$/i.test(category);
  const subtitle=countBased?`${esc(view)} • ${games.length} qualifying games make up this record.`:`${esc(view)} • game-by-game source history.`;
  app.innerHTML=hero('RECORD BREAKDOWN',`${esc(owner)} • ${esc(category)}`,subtitle)+section(countBased?'EVERY QUALIFYING GAME':'SOURCE GAME HISTORY',sortableTable([{label:'#',key:'n'},{label:'SEASON',key:'season'},{label:'WEEK',key:'week'},{label:'OPPONENT',key:'opp'},{label:'PF',key:'pf'},{label:'PA',key:'pa'},{label:'DIFF',key:'diff'},{label:'RESULT',key:'result'},{label:'TYPE',key:'type'},{label:'',key:'open'}],gameRowsTable(games)));return;
 }
 if(kind==='weekly'){
  await load(['weeklyRanks','games','standingsCareer']);
  const metric=decodeURIComponent(parts[0]||''),requestedView=decodeURIComponent(parts[1]||'Regular Season'),
   view=requestedView==='Playoffs'?'Playoffs':'Regular Season',fid=+parts[2],
   owner=displayOwnerName('',fid),high=metric==='highscores';
  const history=view==='Playoffs'?{count:0,html:'<div class="empty">Weekly performance records are regular-season only.</div>'}:figWeeklyRecordHistory(fid,high);
  app.innerHTML=hero('RECORD BREAKDOWN',`${esc(owner)} • ${high?'WEEKLY HIGH SCORES':'TOP-3 WEEKLY SCORES'}`,
   `${history.count} qualifying regular-season weeks • select any week to see the matchup and lineups.`)+
   section('EVERY QUALIFYING WEEK',history.html);return;
 }

}

async function playerWeeks(){
 await load(['playerLog','games']);navActive('players');
 const data=[...(DATA.playerLog||[])].sort((a,b)=>num(b.starter_points)-num(a.starter_points));
 const headers=[{label:'#',key:'rank'},{label:'PLAYER',key:'player'},{label:'POS',key:'pos'},{label:'POINTS',key:'points'},{label:'TEAM',key:'team'},{label:'SEASON',key:'season'},{label:'WEEK',key:'week'},{label:'TYPE',key:'type'},{label:'',key:'open'}];
 const makeRow=(x,i)=>({
  rank: i+1,
  player:playerLink(x.player_id,x.player_name),
  pos:`<span class="pos">${esc(x.position)}</span>`,
  points:money(x.starter_points),
  team:`<a class="fig-playerweeks-team-photo" href="#/team/${+x.franchise_id}" aria-label="Open ${esc(displayOwnerName(x.owner_name,x.franchise_id))} team profile" title="${esc(displayOwnerName(x.owner_name,x.franchise_id))}">${ownerAvatar(x.franchise_id,'fig-playerweeks-avatar')}</a>`,
  season:x.season,week:x.week,type:x.game_type,
  open:figArchivedGameLink(x.season,x.week,x.franchise_id),
  _href:(()=>{const game=figArchivedGameForPlayerWeek(x.season,x.week,x.franchise_id);return game?`#/game/${game.season}/${game.week}/${game.matchup_id}`:null})(),
  _sort:{rank:i+1,player:x.player_name,pos:x.position,points:num(x.starter_points),team:displayOwnerName(x.owner_name,x.franchise_id),season:num(x.season),week:num(x.week),type:x.game_type}
 });
 app.innerHTML=hero('PLAYER RECORD','HIGHEST SCORING PLAYER WEEKS','Every official starter performance ranked by points.')+
  section('FULL HISTORY',pagedWeekHistory(headers,data,makeRow,{label:'player weeks'}));
}

async function rivalryDetail(a,b){
 await load(['standingsCareer','h2h','games']);navActive('h2h');
 if(a==='james'){const james=DATA.standingsCareer.find(x=>+x.franchise_id===10);const rows=DATA.h2h.filter(x=>+x.franchise_id===10).sort((x,y)=>num(y.games)-num(x.games)).map(x=>({opp:ownerLink(x.opponent,x.opponent_franchise_id),g:x.games,w:x.wins,l:x.losses,pct:pct(x.win_pct),diff:`${num(x.point_differential)>=0?'+':''}${money(x.point_differential)}`,_sort:{opp:displayOwnerName(x.opponent,x.opponent_franchise_id),g:x.games,w:x.wins,l:x.losses,pct:x.win_pct,diff:x.point_differential}}));app.innerHTML=hero('SPECIAL RIVALRY',`${ownerName(james.owner_name,10)} VS EVERYBODY`,'Every James matchup is personal.')+section('THE LEAGUE',sortableTable([{label:'OPPONENT',key:'opp'},{label:'G',key:'g'},{label:'W',key:'w'},{label:'L',key:'l'},{label:'WIN %',key:'pct'},{label:'DIFF',key:'diff'}],rows));return}
 a=+a;b=+b;const r=DATA.h2h.find(x=>+x.franchise_id===a&&+x.opponent_franchise_id===b),ta=DATA.standingsCareer.find(x=>+x.franchise_id===a),tb=DATA.standingsCareer.find(x=>+x.franchise_id===b);const games=DATA.games.filter(g=>(+g.franchise_1===a&&+g.franchise_2===b)||(+g.franchise_1===b&&+g.franchise_2===a)).sort((x,y)=>+y.season-+x.season||+y.week-+x.week);const rows=games.map(g=>({open:`<a class="btn-lite" href="#/game/${g.season}/${g.week}/${g.matchup_id}">OPEN</a>`,season:g.season,week:g.week,a:+g.franchise_1===a?money(g.score_1):money(g.score_2),b:+g.franchise_1===b?money(g.score_1):money(g.score_2),winner:ownerLink(g.winner_name,g.winner_franchise_id),margin:money(g.margin),_sort:{season:num(g.season),week:num(g.week),a:+g.franchise_1===a?num(g.score_1):num(g.score_2),b:+g.franchise_1===b?num(g.score_1):num(g.score_2),winner:displayOwnerName(g.winner_name,g.winner_franchise_id),margin:num(g.margin)}}));app.innerHTML=hero('RIVALRY HISTORY',`${ownerName(ta.owner_name,a)} VS ${ownerName(tb.owner_name,b)}`,r?`${r.wins}-${r.losses} series • ${money(r.point_differential)} point differential`:'Series history')+section('EVERY MEETING',sortableTable([{label:'',key:'open'},{label:'SEASON',key:'season'},{label:'WEEK',key:'week'},{label:displayOwnerName(ta.owner_name,a).toUpperCase(),key:'a'},{label:displayOwnerName(tb.owner_name,b).toUpperCase(),key:'b'},{label:'WINNER',key:'winner'},{label:'MARGIN',key:'margin'}],rows));
}

/* Current-week matchup route. The separate live-matchups module owns polling
   and lineup rendering; this shell must exist before it receives its event. */
async function liveMatchPage(weekArg, matchupArg) {
 navActive('home');
 const week=Number(weekArg);
 const matchup=String(matchupArg||'');
 if(!Number.isInteger(week)||week<1||week>18||!/^(?:[0-9]+|solo-[0-9]+)$/.test(matchup)){
  app.innerHTML=hero('LIVE MATCHUP','MATCHUP UNAVAILABLE')+
   section('LIVE LINEUPS','<div class="fig-live-empty">Invalid matchup link. <a href="#/home">Back to live scores →</a></div>');
  return;
 }
 app.innerHTML=hero('LIVE MATCHUP','WEEK '+week+' LINEUPS')+
  '<div class="toolbar"><a href="#/home" class="pill">← LIVE SCOREBOARD</a></div>'+
  section('STARTERS & BENCH',
   '<div id="figLiveDetailStatus" role="status" aria-live="polite">Connecting to Sleeper…</div>'+
   '<div id="figLiveDetail" data-week="'+week+'" data-matchup="'+esc(matchup)+'">'+
   '<div class="fig-live-empty">Loading current matchups and player lineups…</div></div>');
 // Give the independently loaded live module a chance to attach its listener.
 setTimeout(()=>window.dispatchEvent(new Event('fig:live-route')),0);
}

function figRecordDetailNavigation(kind){
 const heroElement=app.querySelector(':scope > .hero');
 if(!heroElement)return;
 const nav=document.createElement('nav');
 nav.className='fig-rd-navigation';
 nav.setAttribute('aria-label','Record detail navigation');
 const link=document.createElement('a');
 link.href=kind==='streak'?'#/streaks':'#/records';
 link.textContent=kind==='streak'?'← STREAKS':'← RECORDS';
 const locationLabel=document.createElement('span');
 locationLabel.textContent='HISTORICAL BREAKDOWN';
 nav.append(link,locationLabel);
 app.insertBefore(nav,heroElement);
}
async function route(){document.title='Fromm is Garbage – League Archive';window.scrollTo(0,0);const tn=$('#topNav');if(tn)tn.classList.remove('open');const parts=(location.hash.replace(/^#\//,'')||'home').split('/');
 const recordDetails=['breakdown','record','special','streak','playerweeks','playerbombrank','playerbomb'].includes(parts[0])||(parts[0]==='singleseasons'&&Boolean(parts[1]));
 app.classList.toggle('fig-record-detail-page',recordDetails);
 try{if(parts[0]==='home'){await home();}else if(parts[0]==='hall-of-fame'){navActive('');await window.figHallOfFame({load,DATA,app},parts[1],parts[2],parts[3],parts[4]);}else if(parts[0]==='boekmuse'){navActive('');await window.figLeagueSearch.render(parts.slice(1).join('/'));}else if(parts[0]==='ask'){location.replace('#/boekmuse'+(parts.length>1?'/'+parts.slice(1).join('/') : ''));return;}else if(parts[0]==='standings'){location.hash='#/home';return;}else if(parts[0]==='champions')await champions();else if(parts[0]==='playoff-calculator')await window.figPlayoffCalculator(parts[1],parts[2]);else if(parts[0]==='historical-predictions')await window.figHistoricalPredictions(parts[1],parts[2]);else if(parts[0]==='playoffbracket')await playoffBracket(parts[1]);else if(parts[0]==='teams')await teams();else if(parts[0]==='dynasty')await dynastyValues();else if(parts[0]==='dynasty-dominance')await window.figDynastyDominance(parts[1],parts[2],parts[3]);else if(parts[0]==='stock-market')await window.figDynastyMarket('market',parts[1]);else if(parts[0]==='championship-window'){location.replace('#/stock-market');return;}else if(parts[0]==='minigames')await minigames();else if(parts[0]==='team')await team(parts[1],parts[2],parts[3]);else if(parts[0]==='teamseason')await teamSeason(parts[1],parts[2]);else if(parts[0]==='livematch')await liveMatchPage(parts[1],parts[2]);else if(parts[0]==='game')await gameDetail(parts[1],parts[2],parts[3]);else if(parts[0]==='teamseason')await teamSeason(parts[1],parts[2]);else if(parts[0]==='game')await gameDetail(parts[1],parts[2],parts[3]);else if(parts[0]==='records')await records();else if(parts[0]==='record')await recordDetail(parts[1],parts[2],parts[3]);else if(parts[0]==='special')await specialRecord(parts[1],parts[2]);else if(parts[0]==='singleseasons')await singleSeasonRecords(parts[1]);else if(parts[0]==='breakdown')await breakdown(parts[1],...parts.slice(2));else if(parts[0]==='playerweeks')await playerWeeks();else if(parts[0]==='streaks')await streaks();else if(parts[0]==='streak')await streakDetail(parts[1],parts[2]);else if(parts[0]==='players')await players();else if(parts[0]==='playerbombrank')await playerBombLeaderboard(parts[1],parts[2],parts[3]);else if(parts[0]==='playerbomb')await playerBombBreakdown(parts[1],parts[2],parts[3],parts[4],parts[5]);else if(parts[0]==='player')await player(parts[1]);else if(parts[0]==='h2h')await h2h();else if(parts[0]==='matchup')await matchupHistory(parts[1],parts[2]);else if(parts[0]==='rivalry')await home();else if(parts[0]==='games')await gamesArchive();else if(parts[0]==='draft'){if(parts[1]==='team')await draftTeamRanking(parts[2],parts[3]);else await draft(parts[1]);}else if(parts[0]==='trades')await trades();else if(parts[0]==='manager-ratings')await managerRatings();else if(parts[0]==='manager')await managerRatings(parts[1]);else if(parts[0]==='more')await more();else await home();if(recordDetails)figRecordDetailNavigation(parts[0]);}catch(e){console.error(e);app.innerHTML=`<div class="empty"><strong>Could not load this page.</strong><br><br>${esc(e.message)}</div>`}}
// Check the published snapshot, not Sleeper itself. One tiny request per visible
// browser tab every minute; the server-side build owns official records.
// Inactive tabs do not poll. A changed snapshot is applied without a hard reload.
let publishedSnapshot=null,checkingSnapshot=false;
async function checkPublishedSnapshot(){
 if(document.hidden||checkingSnapshot)return;
 checkingSnapshot=true;
 try{
  const response=await fetch('data/refresh_manifest.json',{cache:'no-store'});
  if(!response.ok)return; // Backwards-compatible with an older deployment.
  const manifest=await response.json();
  const revision=String(manifest.updated_at||'');
  if(!revision)return;
  if(publishedSnapshot===null){publishedSnapshot=revision;return;}
  if(revision!==publishedSnapshot){
   publishedSnapshot=revision;
   Object.keys(DATA).forEach(key=>delete DATA[key]);
   window.figLeagueSearch?.invalidate?.();
   window.figDynastyDominanceInvalidate?.();
   await route();
  }
 }catch(error){console.warn('Unable to check published league snapshot:',error)}
 finally{checkingSnapshot=false}
}
setInterval(checkPublishedSnapshot,60*1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkPublishedSnapshot()});
checkPublishedSnapshot();

const mb=$('#menuButton');if(mb)mb.onclick=()=>{const tn=$('#topNav');if(tn)tn.classList.toggle('open')};window.addEventListener('hashchange',route);route();
