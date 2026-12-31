'use strict';
// Derive comparison seasons independently from the published schedule.
module.exports=function expectedRanks(){
 const teams=require('../data/team_season_master.json');
 const settings=require('../data/league_settings.json');
 const starts=require('../data/player_game_log.json');
 const records=require('../data/single_season_records.json');
 const eligible=new Set();
 for(const league of settings){
  const year=String(league.season);
  const s=typeof league.settings_json==='string'?JSON.parse(league.settings_json):league.settings_json;
  const length=Number(s.playoff_week_start)-Number(s.start_week||1);
  const rows=teams.filter(t=>String(t.season)===year);
  if(rows.length&&rows.every(t=>String(t.season_complete)==='true'||(length>0&&Number(t.games)>=length)))eligible.add(year);
 }
 return function ranking(category,n){
  let values;
  if(category.endsWith('BOMBS')){
   const min=parseInt(category,10),counts=new Map();
   for(const x of starts){
    if(!eligible.has(String(x.season))||x.game_type!=='Regular Season')continue;
    if(!(x.starter_points>=min && (min===50||x.starter_points<min+10)))continue;
    const key=x.season+':'+x.franchise_id;
    counts.set(key,(counts.get(key)||0)+1);
   }
   values=[...counts.values()];
  }else values=records.filter(x=>eligible.has(String(x.season))&&x.record_category===category).map(x=>Number(x.value));
  if(!values.includes(n))throw Error('Missing archived total for '+category);
  return {rank:1+values.filter(v=>v>n).length,tied:values.filter(v=>v===n).length>1};
 };
};
