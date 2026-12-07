/* Live projections: earned fantasy points + expected scoring for remaining NFL time.
   A kickoff zero is not a full-game zero. Final games use exact Sleeper points.
   Game-clock outages retain the full pregame projection rather than deleting it.
   No in-progress results are ever entered into official historical records. */
(function(global) {
  'use strict';
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const norm=team=>{
    const key=String(team||'').toUpperCase().trim();
    return ({WAS:'WSH',JAC:'JAX',LA:'LAR',STL:'LAR',OAK:'LV',SD:'LAC'})[key]||key;
  };
  const finite=value=>{
    if(value===null||value===undefined||value==='')return null;
    const n=Number(value);
    return Number.isFinite(n)?n:null;
  };
  function clockSeconds(status) {
    const match=String(status&&status.displayClock||'').match(/^(\d+):(\d{2})$/);
    if(match)return clamp(Number(match[1])*60+Number(match[2]),0,900);
    const numeric=finite(status&&status.clock);
    return numeric===null?null:clamp(numeric,0,900);
  }
  function teamGameStates(scoreboard) {
    const statuses={};
    for(const event of (Array.isArray(scoreboard&&scoreboard.events)?scoreboard.events:[])) {
      const game=Array.isArray(event.competitions)?event.competitions[0]:null;
      const status=(game&&game.status)||(event.status)||{};
      const type=status.type||{};
      const state=String(type.state||'').toLowerCase();
      const completed=type.completed===true||state==='post';
      const started=completed||state==='in';
      const phase=completed?'FINAL':started?'LIVE':'PRE';
      // Regulation quarters are 15 minutes. Do not infer a played percentage
      // from a missing clock, because treating an unknown clock as 0 remaining
      // can severely under-project all starters immediately after kickoff.
      let progress=phase==='FINAL'?1:phase==='PRE'?0:null;
      if(phase==='LIVE') {
        const period=finite(status.period);
        const remaining=clockSeconds(status);
        if(period!==null&&period>=5)progress=1; // overtime, regulation elapsed
        else if(period!==null&&period>=1&&period<=4&&remaining!==null)
          progress=clamp(((period-1)*900+(900-remaining))/3600,0,1);
      }
      const teams=game&&Array.isArray(game.competitors)?game.competitors:[];
      for(const competitor of teams) {
        const abbreviation=norm(competitor.team&&competitor.team.abbreviation);
        if(abbreviation)statuses[abbreviation]={phase,progress};
      }
    }
    return statuses;
  }
  function startedTeams(scoreboard) {
    const results={};
    for(const [team,status] of Object.entries(teamGameStates(scoreboard)))
      results[team]=status.phase;
    return results;
  }
  // The only calculation for a starter's in-progress expected final total.
  // Shared by the simulation and the visible per-player detail breakdown.
  function projectedContribution(pregame, live) {
    const baseline=finite(pregame);
    const points=live&&finite(live.points);
    if(points===null||!live)return baseline;
    const phase=live.phase;
    if(phase==='FINAL')return points;
    const progress=finite(live.progress);
    if(phase!=='LIVE'||progress===null) {
      // With zero historical projection, earned points are the only estimate.
      // Keep the full-game forecast for established players during outages.
      return baseline===0?points:baseline;
    }
    if(baseline===null)return progress>=1?points:null;
    return points + baseline*(1-clamp(progress,0,1));
  }
  // A newly added starter may be absent from historical scoring or have
  // null fields in the published roster. Keep known identity fields.
  const validId=id=>id!=null&&!['','0','null','undefined'].includes(String(id).trim().toLowerCase());
  function mergePlayerMetadata({roster,playerNames,matchups,season,directory}) {
    const result=Object.create(null);
    function add(id,fields) {
      if(!validId(id))return;
      const key=String(id);
      const person=result[key]||(result[key]={player_id:key,season:Number(season)});
      for(const [field,value] of Object.entries(fields)){
        if(value!=null&&String(value).trim())person[field]=value;
      }
    }
    for(const [id,p] of Object.entries(playerNames||{})){
      if(p)add(id,{player_name:p.name||p.player_name,position:p.position});
    }
    for(const p of (Array.isArray(roster)?roster:[])){
      if(p&&+p.season===+season)add(p.player_id,{
        player_name:p.player_name||p.full_name,position:p.position,
        current_nfl_team:p.current_nfl_team||p.nfl_team
      });
    }
    for(const row of (Array.isArray(matchups)?matchups:[])){
      const ids=[...(Array.isArray(row.players)?row.players:[]),
        ...(Array.isArray(row.starters)?row.starters:[])];
      for(const id of ids){
        if(!validId(id))continue;
        const p=directory&&directory[String(id)];
        add(id,p?{player_name:p.full_name||[p.first_name,p.last_name].filter(Boolean).join(' '),
          position:p.position||(p.fantasy_positions||[])[0],current_nfl_team:p.team}:{});
      }
    }
    return result;
  }
  function needsStarterMetadata(matchups,metadata){
    return (Array.isArray(matchups)?matchups:[]).some(row=>
      (Array.isArray(row.starters)?row.starters:[]).some(id=>{
        if(!validId(id))return false;
        const p=metadata[String(id)];
        return !p||!p.player_name||!p.position||!p.current_nfl_team;
      }));
  }
  function getLiveOverrides({matchups,roster,scoreboard,season}) {
    const states=teamGameStates(scoreboard),teams={};
    for(const p of (Array.isArray(roster)?roster:[])) {
      if(+p.season!==+season||!p.player_id)continue;
      teams[String(p.player_id)]=norm(p.current_nfl_team||p.nfl_team);
    }
    const result={};
    for(const row of (Array.isArray(matchups)?matchups:[])) {
      const starters=Array.isArray(row.starters)?row.starters:[];
      const points=row.players_points&&typeof row.players_points==='object'?row.players_points:{};
      const positional=Array.isArray(row.starters_points)?row.starters_points:[];
      for(let i=0;i<starters.length;i++) {
        const id=String(starters[i]||'');
        if(!id||id==='0')continue;
        const raw=Object.prototype.hasOwnProperty.call(points,id)?points[id]:positional[i];
        const scored=finite(raw);
        if(scored===null)continue;
        const status=states[teams[id]];
        // Nonzero Sleeper points imply live play even when ESPN's status lags,
        // but without a clock we must retain the pregame expected total.
        if((!status||status.phase==='PRE')&&scored===0)continue;
        const phase=status&&status.phase!=='PRE'?status.phase:'LIVE';
        result[id]={points:scored,phase,progress:status&&status.phase!=='PRE'?status.progress:null};
      }
    }
    return result;
  }
  const api={startedTeams,teamGameStates,getLiveOverrides,projectedContribution,mergePlayerMetadata,needsStarterMetadata};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(global)global.figPlayoffLivePoints=api;
})(typeof window!=='undefined'?window:null);
