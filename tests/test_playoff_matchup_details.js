/* Weekly expected-based matchup forecast and pre-Sunday context. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const file=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
const calc=file('playoff-calculator-v167.js');
const css=file('playoff-calculator-v167.css');
const html=file('index.html');
const sw=file('sw.js');
const scores=JSON.parse(file('data/playoff_player_scores.json'));
const rosters=JSON.parse(file('data/current_roster.json'));
const settings=JSON.parse(file('data/league_settings.json'));
const {calculate,bestLineup}=require('../playoff-lineup-model-v191.js');

assert.match(calc,/function renderMatchupRoute\(\)/,'dedicated drilldown renderer exists');
assert.match(calc,/pcl-model-summary-compact/,'week-based expected and historical scorecards in matchup summaries');
assert.match(calc,/pcl-model-score-card pcl-model-score-primary/,'expected starter total is the emphasized card');
assert.match(calc,/EXPECTED STARTER TOTAL/,'expected starter total remains visible');
assert.match(calc,/data-math-id/,'supporting metrics remain available in expandable details');
assert.match(calc,/expandedMath\[panel\.dataset\.mathId\]=panel\.open/,'expanded calculation survives live polling refresh');
assert.match(calc,/TEAM BASELINE/,'team baseline preserved in on-demand calculation');
assert.match(calc,/BEST LINEUP/,'full-roster potential replaces usual lineup');
assert.match(calc,/PRE-WEEK PROJECTION/,'pre-week starter total remains visible');
assert.match(calc,/adjustment\.pregameStarterTotal/);
assert.match(calc,/LINEUP ADJUSTMENT/,'exact adjustment preserved in on-demand calculation');
assert.match(css,/\.pcl-model-summary-compact\{/,'responsive compact scorecard styling');
assert.match(css,/\.pcl-model-method-stats\{/,'supporting metric styling');

assert.match(calc,/routeType==='matchup'\?'matchup'/,'deep-link routes into inspection');
assert.match(calc,/routeMode==='matchup'\)\{renderMatchupRoute\(\);return;\}/,'route renders its dedicated page');
assert.match(calc,/\(firstWeek>END\?roundGames:allGames\(\)\)\.find\(function\(g\)\{return g\.week===firstWeek&&g\.key===selectedMatchupKey;/,
 'old or invalid weeks are not treated as current');
assert.match(calc,/VIEW STARTER PROJECTIONS/,'current matchup has explicit inspect link');
assert.match(calc,/selectedWeek===firstWeek&&modelWeekIsReady\(\)/,
 'verified next week also offers an early projection inspection');
assert.match(calc,/pcl-model-player-averages/,'each starter displays individual scoring history');
assert.match(calc,/score\.last8_avg/,'last eight average shown');
assert.match(calc,/score\.last3_avg/,'last three average shown');
assert.match(calc,/score\.projection/,'weighted player PPG displayed');
assert.match(calc,/adjustment\.starterTotal/,'starting lineup total matches actual shared model');
assert.match(calc,/adjustment\.typicalTotal/,'usual lineup used in sim displayed');
assert.match(calc,/strength\[id\]\.lineupDelta/,'same lineup adjustment as sim displayed');
assert.match(calc,/strength\[id\]\.weekMean/,'simulated adjusted week mean displayed');
assert.match(calc,/lineupSnapshot=snapshot;lineupAdjustments=adjustments;/,
 'details reuse the exact scored model snapshot rather than duplicating calculations');
assert.match(calc,/return \[round\(pa\),round\(pb\)\]/);
assert.match(css,/\.pcl-model-teams\{/);
assert.match(css,/@media\(max-width:699px\)/);
assert.match(html,/playoff-calculator-v167\.js\?v=\d+/);
assert.match(html,/playoff-calculator-v167\.css\?v=290/);
const appRevision=html.match(/app\.js\?v=(\d+)/);
assert.ok(appRevision,'app script revision exists');
const cacheRevision=Number(sw.match(/fig-league-shell-v(\d+)/)?.[1]);
assert.ok(cacheRevision>=Number(appRevision[1]),'service worker cache revision is not older than deployed app revision');
assert.match(html,/dynasty-market-v209\.js\?v=\d+/,'market module is registered with a version');
assert.match(html,/dynasty-market-v209\.css\?v=\d+/,'market stylesheet is registered with a version');

assert.equal(scores.season,Math.max(...settings.map(x=>+x.season)));
const rates=Object.values(scores.players);
assert.ok(rates.length>100);
for(const p of rates) {
  if(p.source==='sleeper_projection') {
    assert.equal(p.games,0,'Sleeper fallback must not invent prior appearances');
    assert.equal(p.last8_avg,null,'no-history fallback has no historical average');
    assert.ok(p.projection>0,'Sleeper fallback is a usable current-week forecast');
  } else {
    assert.ok(p.games>0&&p.games<=Math.min(scores.through_week,8),'only current season samples included');
    assert.ok(Math.abs(p.projection-(0.7*p.last8_avg+0.3*p.last3_avg))<0.0002,
     'NFL-based PPG is the exact 70/30 formula');
  }
}
const teamRows=[];
for(let id=1;id<=10;id++){
 const ids=rosters.filter(x=>+x.season===scores.season&&+x.franchise_id===id&&x.is_starter)
   .sort((a,b)=>+a.lineup_order-(+b.lineup_order)).map(x=>String(x.player_id));
 if(ids.length!==10)break;
 teamRows.push({roster_id:id,starters:ids});
}
if(teamRows.length===10&&scores.through_week>=1){
 const outputs=calculate({year:scores.season,week:scores.through_week+1,matchups:teamRows,playerScores:scores});
 assert.equal(Object.keys(outputs).length,10);
 for(const [tid,result] of Object.entries(outputs)){
   if(!result.available)continue;
   const team=teamRows.find(x=>String(x.roster_id)===tid);
   const total=team.starters.reduce((sum,id)=>sum+(scores.players[id]&&scores.players[id].games>0?scores.players[id].projection:0),0);
   assert.ok(Math.abs(total-result.starterTotal)<1e-5,'all ten visible starter PPGs sum exactly');
   assert.ok(Math.abs(result.delta-Math.max(-30,Math.min(30,.7*(result.starterTotal-result.typicalTotal))))<1e-5,
     'drilldown adjustment equals the existing simulation');
 }
}
console.log('Current matchup starter drilldown and real scoring inputs passed');

const sampleRoster=[
 {player_id:'q1',position:'QB',is_reserve:true},
 {player_id:'q2',position:'QB',is_taxi:true},
 {player_id:'r1',position:'RB'},{player_id:'r2',position:'RB'},
 {player_id:'w1',position:'WR'},{player_id:'t1',position:'TE'},
 {player_id:'unknown',position:'WR'},{player_id:'q1',position:'QB'}
];
const sampleRates={q1:{games:5,projection:30},q2:{games:5,projection:29},
 r1:{games:5,projection:20},r2:{games:5,projection:18},w1:{games:5,projection:25},
 t1:{games:5,projection:10},unknown:{games:0,projection:99}};
const optimal=bestLineup({roster:sampleRoster,positions:['QB','RB','WR','FLEX','SUPER_FLEX'],playerScores:sampleRates});
assert.equal(optimal.total,122,'best roster includes IR and taxi and optimizes flexible slots');
assert.equal(new Set(optimal.starters).size,5,'no player is counted twice');
assert.ok(optimal.starters.includes('q1')&&optimal.starters.includes('q2'));
const noHistory=bestLineup({roster:[sampleRoster[6]],positions:['WR','WR'],playerScores:sampleRates});
assert.equal(noHistory.total,0,'players without completed history contribute zero');
assert.equal(noHistory.filled,1,'vacant slots are not invented');
