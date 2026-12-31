/* FIG League Playoff Lab v188. Read-only Sleeper schedule; official results remain in published JSON. */
(function () {
 'use strict';
 var root, standings, history, teamById, strength, leagueId, year, firstWeek, weeks, sources, selectedWeek, picked, customSchedule, scoreDrafts, selectedTeam, oddsResults, bracketPicks, bracketScores, bracketSeason, activeSleeperWeek, currentWeekLineups, lineupActive, lineupSource, lineupActiveCount, lineupSnapshot, lineupAdjustments, selectedMatchupKey, liveActuals, matchupPolling=false;
 var lineupPlayerMetadata={},nflDirectoryPromise=null,nflDirectoryRetryAt=0;
 var N=8000, END=14, SPOTS=5, BYES=3, lastOddsKey=null, cachedOdds=null, routeMode='main';
 var safe=function(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c] || '&#39;';});};
 var fmt=function(x){return Number(x||0).toLocaleString(undefined,{maximumFractionDigits:2});};
 var pc=function(x){return (100*x).toFixed(1)+'%';};
 var round=function(n){return Math.round(n*100)/100;};
 var clamp=function(x,a,b){return Math.min(b,Math.max(a,x));};
 var name=function(id){return (teamById[id]&&teamById[id].name)||('Team '+id);};
 var img=function(id,cls){return '<img class="'+(cls||'pcl-avatar')+'" src="'+safe(OWNER_AVATAR_BY_ID[id]||'')+'" alt="" loading="lazy">';};
 var matchKey=function(w,a,b){return w+'_'+Math.min(a,b)+'_'+Math.max(a,b);};
 var storeKey=function(suffix){return 'fig-playoff-lab-'+year+'-'+firstWeek+'-'+suffix;};
 var save=function(){try{localStorage.setItem(storeKey('picks'),JSON.stringify(picked));localStorage.setItem(storeKey('schedule'),JSON.stringify(customSchedule));}catch(e){}};
 var read=function(suffix){try{return JSON.parse(localStorage.getItem(storeKey(suffix))||'{}')||{};}catch(e){return {};}};
 var saveBracket=function(){try{localStorage.setItem(storeKey('bracket'),JSON.stringify({picks:bracketPicks,scores:bracketScores,season:bracketSeason}));}catch(e){}};
 // Postseason results advance the title path independently of regular-season records.
 var completed={},roundGames=[],TITLE=17,nextArchiveCheck=0;
 // Shared by the home scoreboard and calculator. Keep the live view's state isolated.
 function titlePath(year,teams,archive){
   var completed={},roundGames=[];
   var seeds=teams.slice().sort(standingsSort).map(function(t){return t.id;});
   function match(key,week,a,b){
     var id=matchKey(week,a,b);
     var row=archive.find(function(r){
       return +r.season===year&&+r.week===week&&r.game_type==='Postseason'&&
         matchKey(week,+r.franchise_1,+r.franchise_2)===id;
     });
     if(row&&[a,b].includes(+row.winner_franchise_id)){
       var forward=+row.franchise_1===a;
       completed[key]={week:week,a:a,b:b,winner:+row.winner_franchise_id,
         scoreA:+(forward?row.score_1:row.score_2),scoreB:+(forward?row.score_2:row.score_1)};
       return +row.winner_franchise_id;
     }
     roundGames.push({week:week,a:a,b:b,key:id});
   }
   var p=match('playin',15,seeds[3],seeds[4]);
   if(p){
     var left=match('semi1',16,seeds[0],p);
     var right=match('semi2',16,seeds[1],seeds[2]);
     if(left&&right)match('final',17,left,right);
   }
   return {completed:completed,roundGames:roundGames};
 }
 window.figTitlePath=titlePath;
 function preparePlayoffs(){
   var path=titlePath(year,baseRows(),DATA.allGames||[]);
   completed=path.completed;
   roundGames=path.roundGames;
   firstWeek=selectedWeek=roundGames.length?roundGames[0].week:TITLE;
 }
 function playoffRows(rows){
   if(!Array.isArray(rows)||!roundGames.length)return null;
   var byId={};
   for(var row of rows){
     if(!teamById[+row.roster_id]||byId[+row.roster_id])return null;
     byId[+row.roster_id]=row;
   }
   if(!roundGames.every(function(g){
     return usableStarterSlots(byId[g.a])&&usableStarterSlots(byId[g.b]);
   }))return null;
   // Byes and eliminated teams may be absent from Sleeper's response.
   return standings.map(function(t){return byId[t.id]||{roster_id:t.id,starters:[]};});
 }
 function renderPostseason(){
   var result=oddsForCurrentScenario();
   var title=completed.final?'CHAMPION':({15:'PLAY-IN',16:'SEMIFINALS',17:'CHAMPIONSHIP'})[firstWeek];
   var recap=Object.values(completed).map(function(g){
     return '<div class="pcl-caption">W'+g.week+' · '+safe(name(g.a))+' '+fmt(g.scoreA)+' – '+fmt(g.scoreB)+' '+safe(name(g.b))+'</div>';
   }).join('');
   var seeds=baseRows().sort(standingsSort).slice(0,SPOTS);
   var table=seeds.map(function(t,i){
     return '<tr class="pcl-clickable-row" data-team-row="'+t.id+'" tabindex="0" role="link"><td>#'+(i+1)+'</td><td><span class="pcl-team-btn">'+img(t.id)+safe(name(t.id))+'</span></td><td class="pcl-prob pcl-title-odds">'+pctCell(result[t.id].champ)+'</td></tr>';
   }).join('');
   root.innerHTML='<section id="pclWeekArea" class="section pcl-section pcl-whatif"><div class="pcl-section-head"><h2>WEEK '+firstWeek+' · '+title+'</h2><span>'+
     (completed.final?safe(name(completed.final.winner)):(lineupActive?safe(modelLineupLabel()):'TEAM PROJECTIONS ONLY'))+'</span></div>'+
     (completed.final?'':'<div class="pcl-actions"><button type="button" data-reset="1">RESET SCENARIO</button><button type="button" data-refresh="1">RECHECK SLEEPER</button></div><div class="pcl-week-tabs" id="pclWeeks"></div><div class="pcl-match-list" id="pclGames"></div>')+
     '</section><section class="section pcl-section"><div class="pcl-section-head"><h2>CHAMPIONSHIP ODDS</h2><span>'+
     (completed.final?'FINAL':roundGames.some(function(g){return picked[g.key];})?'WHAT-IF · PICKS APPLIED':'8,000 SIMULATIONS')+
     '</span></div><div class="pcl-table-wrap"><table class="pcl-table"><thead><tr><th>SEED</th><th>TEAM</th><th>CHAMPION</th></tr></thead><tbody>'+table+'</tbody></table></div>'+
     recap+'<a class="pcl-bracket-open" href="#/playoff-calculator/bracket">OPEN PLAYOFF BRACKET →</a></section>';
   if(!completed.final)renderWeeks();
 }
 function modelWeekStatus(){
   if(firstWeek>END)return {ready:!!roundGames.length,early:activeSleeperWeek===firstWeek-1,week:firstWeek};
   return window.figPlayoffWeekGate?
     window.figPlayoffWeekGate.weekStatus({
       lastCompletedWeek:firstWeek-1,activeSleeperWeek:activeSleeperWeek,
       regularSeasonEnd:END
     }):
     {ready:activeSleeperWeek===firstWeek,early:false,week:firstWeek};
 }
 function modelWeekIsReady(){return modelWeekStatus().ready;}
 function modelWeekIsEarly(){return modelWeekStatus().early;}
 function modelLineupLabel(){
   return modelWeekIsEarly()?
     (lineupSource==='LIVE'?'SLEEPER WEEK '+firstWeek+' PREVIEW':
       lineupSource==='ROSTER SNAPSHOT'?'PREVIOUS LINEUP SNAPSHOT · PROVISIONAL':
       'WEEK '+firstWeek+' PREVIEW'):
     (lineupSource||'UNAVAILABLE');
 }
 function getStandings(){
   var current=(DATA.currentStandings||[]), league=DATA.leagueSettings||[];
   var match=league.slice().sort(function(a,b){return Number(b.season)-Number(a.season);})[0]||{};
   year=Number(match.season)||2026;
   leagueId=String(match.league_id||'');
   var settings={};try{settings=JSON.parse(match.settings_json||'{}');}catch(e){}
   activeSleeperWeek=['in_season','post_season','complete'].includes(match.status)?Number(settings.leg):null;
   if(settings.playoff_teams!==SPOTS||settings.playoff_week_start!==15||settings.num_teams!==10){throw Error('Playoff settings have changed. Calculator requires the confirmed 10-team, five-playoff-team, Week 15 format.');}
   standings=current.filter(function(t){return +t.season===year;}).map(function(t){
     return {id:+t.franchise_id,name:displayOwnerName(t.owner_name,t.franchise_id),wins:+t.wins||0,losses:+t.losses||0,ties:+t.ties||0,pf:+t.points_for||0,apW:+t.all_play_wins||0,apL:+t.all_play_losses||0,apT:+t.all_play_ties||0,apPct:(+t.all_play_win_pct||0)/100};
   });
   if(standings.length!==10)throw Error('Official 2026 standings are incomplete; cannot calculate odds.');
   teamById={};standings.forEach(function(x){teamById[x.id]=x;});
   history=(DATA.weeklyRanks||[]).filter(function(x){return +x.season===year && +x.week>=1 && +x.week<=END && Number.isFinite(+x.points_for);});
   firstWeek=1+Math.max(0,...history.map(function(x){return +x.week||0;}));
   firstWeek=clamp(firstWeek,1,15);
   var gp=standings[0].wins+standings[0].losses+standings[0].ties;
   if(firstWeek!==gp+1)throw Error('Official standings and completed weekly scoring data are out of sync. Please wait for the next Sleeper archive refresh.');
   selectedWeek=firstWeek;
 }
 function computeStrength(){
   var all=history.map(function(r){return +r.points_for;});
   var avg=all.reduce(function(s,v){return s+v;},0)/Math.max(1,all.length);
   // Prior-season results are used ONLY to fill an eight-game deviation window.
   // They never contribute to a team's projected current-season scoring mean.
   var priorHistory=(DATA.weeklyRanks||[]).filter(function(r){
     return +r.season===year-1 && +r.week>=1 && +r.week<=END && Number.isFinite(+r.points_for);
   });
   strength={};
   standings.forEach(function(t){
     var scores=history.filter(function(r){return +r.franchise_id===t.id;})
       .sort(function(a,b){return a.week-b.week;}).map(function(r){return +r.points_for;});
     var season=scores.reduce(function(s,v){return s+v;},0)/Math.max(1,scores.length);
     if(!scores.length)season=avg;
     var recent=scores.slice(-3).reduce(function(s,v){return s+v;},0)/Math.max(1,Math.min(3,scores.length));
     if(!scores.length)recent=avg;
     // Team Model PPG is the current-season mean; recent form is informational only.
     var mean=clamp(season,35,300);
     // Estimate each franchise's volatility from its last eight completed
     // regular-season games. Fill any missing current-season games with the
     // most recent regular-season games from the immediately prior season.
     var currentWindow=scores.slice(-8);
     var missing=Math.max(0,8-currentWindow.length);
     var previous=priorHistory.filter(function(r){return +r.franchise_id===t.id;})
       .sort(function(a,b){return a.week-b.week;}).map(function(r){return +r.points_for;});
     var priorWindow=missing?previous.slice(-missing):[];
     // Normalize prior-season games against that season's full regular-season
     // mean. Center current games on their selected rolling-window mean.
     // This prevents a change in team strength between seasons from being
     // mistaken for week-to-week volatility.
     var currentAvg=currentWindow.reduce(function(s,v){return s+v;},0)/Math.max(1,currentWindow.length);
     var previousAvg=previous.reduce(function(s,v){return s+v;},0)/Math.max(1,previous.length);
     var squared=currentWindow.reduce(function(sum,v){return sum+Math.pow(v-currentAvg,2);},0)+
       priorWindow.reduce(function(sum,v){return sum+Math.pow(v-previousAvg,2);},0);
     var sampleSize=currentWindow.length+priorWindow.length;
     var variability=sampleSize?Math.sqrt(squared/sampleSize):0;
     // All-play is displayed as an official league metric, but it does not
     // change predicted points or a team's own scoring standard deviation.
     var apTotal=t.apW+t.apL+t.apT;
     var ap=apTotal?(t.apW+t.apT*.5)/apTotal:.5;
     strength[t.id]={mean:mean,sd:variability,season:season,recent:recent,allPlay:ap,
       sdGames:sampleSize,sdPriorGames:priorWindow.length,
        completedScores:scores};
   });
 }
 function validPairs(pairs){
   if(!Array.isArray(pairs)||pairs.length!==5)return false;
   var ids=[];
   for(var i=0;i<pairs.length;i++){
     if(!Array.isArray(pairs[i])||pairs[i].length!==2)return false;
     var a=+pairs[i][0],b=+pairs[i][1];
     if(a===b||!teamById[a]||!teamById[b])return false;
     ids.push(a,b);
   }
   return new Set(ids).size===10;
 }
 function parseSleeper(rows){
   if(!Array.isArray(rows)||rows.length!==10)return null;
   var m={};
   rows.forEach(function(r){
     if(r.matchup_id===null||r.matchup_id===undefined)return;
     var key=String(r.matchup_id);
     if(!m[key])m[key]=[];
     m[key].push(+r.roster_id);
   });
   var pairs=Object.keys(m).sort(function(a,b){return +a-(+b);}).map(function(k){return m[k];});
   return validPairs(pairs)?pairs:null;
 }
 // Fetch the large Sleeper directory only when starter metadata is missing.
  // Reuse the result across live polling; retry failed lookups after one minute.
  async function missingPlayerDirectory(){
    if(nflDirectoryPromise)return nflDirectoryPromise;
    if(Date.now()<nflDirectoryRetryAt)return null;
    nflDirectoryPromise=fetch('https://api.sleeper.app/v1/players/nfl',{cache:'default'})
      .then(function(response){
        if(!response.ok)throw Error('NFL player directory HTTP '+response.status);
        return response.json();
      }).catch(function(error){
        console.warn('Live player metadata unavailable:',error);
        nflDirectoryRetryAt=Date.now()+60000;
        nflDirectoryPromise=null;
        return null;
      });
    return nflDirectoryPromise;
  }
  // Dec 27 snapshot. First Down Studio Week 16 props, supplemented by NFL.com
  // first downs via 4for4 where available and estimates for missing props.
  // Rush yds, receiving yds, catches, nonpass TDs, rush+rec first downs,
  // then QB pass yards, TDs, INTs, completions and passing first downs.
  function playoffPropProjections(season,week,league){
    if(+season!==2026||![16,17].includes(+week)||String(league)!=='1311997831757705216')return {};
    // Week 17, Dec 31 afternoon. First Down Studio lines for both finalists.
    // Sleeper supplies Lamb's stat line and QB completions. Estimate first
    // downs from season rates per carry, catch, QB rush yard and completion.
    const lines=+week===17?{
      '1166': [0.5, 0, 0, 0.07, 0.17, 232.5, 1.4, 0.8, 20.84, 10.04], // Kirk Cousins
      '1373': [9.4, 0, 0, 0.07, 0.93, 215.1, 1.1, 0.5, 19.53, 8.02], // Geno Smith
      '1479': [0, 50.7, 4, 0.36, 2.26], // Keenan Allen
      '2449': [0, 43.5, 4.3, 0.27, 1.86], // Stefon Diggs
      '4147': [29.5, 7.5, 1.5, 0.52, 3.24], // Samaje Perine
      '5846': [0, 48.5, 4, 0.3, 2.14], // DK Metcalf
      '5967': [73.5, 18.5, 3.7, 0.62, 4.54], // Tony Pollard
      '5995': [38.5, 19.5, 2.9, 0.34, 2.96], // Justice Hill
      '6786': [0.88, 87.62, 6.01, 0.63, 3.49], // CeeDee Lamb
      '6790': [71.5, 21.5, 3.3, 0.87, 3.8], // D'Andre Swift
      '6797': [23.5, 0, 0, 0.15, 1.09, 218.5, 1.3, 0.7, 19.4, 8.64], // Justin Herbert
      '7002': [0, 29.5, 3.2, 0.29, 1.38], // Juwan Johnson
      '7525': [0, 50.5, 4.5, 0.27, 2.12], // DeVonta Smith
      '7569': [0, 49.5, 4.5, 0.29, 2.25], // Nico Collins
      '7594': [70.5, 19.5, 3.3, 0.78, 5.31], // Chuba Hubbard
      '8130': [0, 59.5, 6.3, 0.45, 2.24], // Trey McBride
      '8138': [88.5, 11.5, 1.8, 1, 4.94], // James Cook III
      '8148': [0, 65.5, 4.4, 0.37, 2.45], // Jameson Williams
      '8151': [86.5, 15.5, 2.6, 1, 5.43], // Kenneth Walker III
      '9228': [4.5, 0, 0, 0.06, 0.36, 239.5, 1.6, 0.8, 21.01, 10.25], // Bryce Young
      '9488': [0, 107.5, 7.6, 0.75, 4.6], // Jaxon Smith-Njigba
      '9509': [72.5, 22.5, 3.6, 0.86, 4.64], // Bijan Robinson
      '9754': [0, 47.5, 3.9, 0.25, 1.56], // Quentin Johnston
      '10236': [0, 41.5, 3.6, 0.33, 1.66], // Dalton Kincaid
      '10859': [0, 35.5, 3.9, 0.31, 1.71], // Sam LaPorta
      '11292': [10.5, 0, 0, 0.1, 0.91, 178.5, 1.1, 0.7, 18.21, 8.38], // Tommy DeVito
      '11566': [29.5, 0, 0, 0.18, 1.2, 205.5, 1.2, 0.6, 20.37, 9.18], // Jayden Daniels
      '11586': [85.5, 8.5, 2, 0.79, 5.1], // Blake Corum
      '11628': [0, 35.5, 3.5, 0.22, 1.85], // Marvin Harrison Jr.
      '11632': [0, 75.5, 6.2, 0.54, 3.14], // Malik Nabers
      '11635': [0, 56.5, 4.8, 0.34, 3.16], // Ladd McConkey
      '11655': [42.5, 10.5, 1.9, 0.39, 1.95], // Tyrone Tracy Jr.
      '12490': [49.5, 8.5, 1.7, 0.69, 2.62], // Bhayshul Tuten
      '12492': [0, 63.5, 5.2, 0.29, 3.08], // Pat Bryant
      '12506': [0, 50.5, 4.7, 0.37, 2.25], // Harold Fannin Jr.
      '12527': [50.1, 39.5, 4.3, 0.98, 3.64], // Ashton Jeanty
      '13269': [17.5, 0, 0, 0.27, 0.76, 239.5, 1.8, 0.6, 20.3, 9.71], // Fernando Mendoza
      '13317': [0, 31.5, 2.9, 0.27, 1.57], // Ted Hurst III
      '13346': [0, 40.5, 2.9, 0.37, 1.73], // Denzel Boston
      '13414': [36.5, 0.5, 0.8, 0.28, 1.68], // Kaelon Black
    }:{
      '8151': [79.5, 16.5, 2.9, 0.87, 5.2], // Kenneth Walker III
      '11632': [0, 66.5, 5.6, 0.41, 3.4], // Malik Nabers
      '12527': [43.5, 36.5, 4.1, 0.87, 4.2], // Ashton Jeanty
      '8130': [0, 61.5, 6.6, 0.44, 3.7], // Trey McBride
      '6786': [0, 86.5, 7.2, 0.66, 4.6], // CeeDee Lamb
      '11604': [0, 79.5, 6.3, 0.59, 4.3], // Brock Bowers
      '12526': [0, 70.5, 5.6, 0.47, 3.5], // Tetairoa McMillan
      '13276': [0, 25.5, 2.4, 0.18, 1.4], // Omar Cooper Jr.
      '7588': [56.5, 12.5, 2.6, 0.94, 3.7], // Javonte Williams
      '8228': [54.5, 17.5, 2.7, 0.55, 3.6], // Jaylen Warren
      '9487': [0, 74.5, 5.2, 0.56, 3.6], // Parker Washington
      '7547': [0, 74.5, 6.6, 0.73, 4], // Amon-Ra St. Brown
      '4217': [0, 65.5, 5.6, 0.47, 3.4], // George Kittle
      '9221': [107.5, 35.5, 4.4, 1.22, 7.4], // Jahmyr Gibbs
      '4034': [58.5, 40.5, 4.4, 0.86, 5], // Christian McCaffrey
      '9506': [75.5, 5.5, 1.4, 0.75, 4.1], // Sean Tucker
      '7594': [80.5, 19.5, 3.1, 0.87, 5.3], // Chuba Hubbard
      '12506': [0, 53.5, 5.1, 0.31, 2.9], // Harold Fannin Jr.
      '13269': [19.5, 0, 0, 0.29, 1.4, 229.5, 1.9, 0.6, 21, 11.2], // Fernando Mendoza
      '8148': [0, 68.5, 4.7, 0.59, 3.2], // Jameson Williams
      '12490': [65.5, 13.5, 1.9, 0.89, 3.9], // Bhayshul Tuten
      '5967': [88.5, 15.5, 3.2, 0.98, 5.5], // Tony Pollard
      '6797': [23.5, 0, 0, 0.21, 1.5, 221.5, 1.5, 0.7, 21.5, 10.9], // Justin Herbert
      '11635': [0, 61.5, 5, 0.45, 3.1], // Ladd McConkey
    };
    // Approximate yardage milestone chances with lognormal tails.
    function tail(mean,threshold,cv){
      if(!mean)return 0;
      const s=Math.sqrt(Math.log(1+cv*cv)),z=(Math.log(threshold/mean)+s*s/2)/s;
      return 1/(1+Math.exp(1.5976*z+.07056*z**3));
    }
    const result={};
    for(const [id,[r,y,rec,td,fd,p=0,pt=0,int=0,cmp=0,pfd=0]] of Object.entries(lines)){
      const base=.1*(r+y)+rec+6*td+.04*p+5*pt-2*int+.3*fd+.15*cmp+.2*pfd;
      const milestones=2*tail(r,100,.5)+tail(r,200,.5)+tail(y,100,.65)+
        2*tail(y,200,.65)+tail(p,300,.3)+tail(p,400,.3);
      // Model long plays and expected fumble / pick-six penalties.
      const catches=rec?rec*.25*[20,30,40].reduce((a,x)=>a+Math.exp(-x*rec/y),0)+
        td*y/(r+y)*Math.exp(-50*rec/y):0;
      const passes=cmp?cmp*Math.exp(-40*cmp/p)+pt*Math.exp(-50*cmp/p):0;
      const penalties=cmp ? .65 : r ? .18 : .10;
      result[id]=base+milestones+catches+passes+r*.0025-penalties;
    }
    return result;
  }
  async function applyCurrentLineups(){
   lineupActive=false;lineupActiveCount=0;lineupSnapshot=null;lineupAdjustments=null;liveActuals={};lineupPlayerMetadata={};
   Object.values(strength).forEach(function(s){
     delete s.weekMean;delete s.weekExpected;delete s.weekSd;delete s.weekProgress;
     delete s.lineupDelta;delete s.pregameWeekMean;delete s.futureMean;
     delete s.weekScoreState;
   });
   lastOddsKey=null;cachedOdds=null;
   if(!currentWeekLineups||!modelWeekIsReady()||
     !window.figPlayoffLineupModel)return;
   try{
     // Player history contains finalized games only; a partial score is not
     // treated as a completed result or added to official standings.
     var response=await fetch('data/playoff_player_scores.json',{cache:'no-store'});
     if(!response.ok)throw Error('Player scores HTTP '+response.status);
     var snapshot=await response.json();
     var props=playoffPropProjections(year,firstWeek,leagueId);
     snapshot.figProps=props;
     var forecastPlayers=Object.assign({},snapshot.players);
     var expectedOverrides={};
     // Keep pre-week totals, best lineup and prior lineup baselines historical.
     Object.keys(props).forEach(function(pid){
       forecastPlayers[pid]=Object.assign({},snapshot.players[pid],{projection:props[pid]});
       expectedOverrides[pid]={expected:props[pid],points:null};
     });
      var liveModel=window.figPlayoffLivePoints;
      var roster=(DATA.currentRoster||[]).filter(function(p){
        return +p.season===year&&String(p.league_id)===leagueId;
      });
      if(liveModel&&liveModel.mergePlayerMetadata){
        var metadataInputs={roster:roster,playerNames:snapshot.player_names,
          matchups:currentWeekLineups,season:year};
        lineupPlayerMetadata=liveModel.mergePlayerMetadata(metadataInputs);
        if(lineupSource==='LIVE'&&liveModel.needsStarterMetadata(currentWeekLineups,lineupPlayerMetadata)){
          var directory=await missingPlayerDirectory();
          if(directory)lineupPlayerMetadata=liveModel.mergePlayerMetadata(
            Object.assign({},metadataInputs,{directory:directory}));
        }
      }
     if(lineupSource==='LIVE'&&window.figPlayoffLivePoints){
       var scoreboard=null;
       try{
         var nfl=await fetch('https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?week='+
           firstWeek+'&seasontype=2&season='+year,{cache:'no-store'});
         if(nfl.ok)scoreboard=await nfl.json();
       }catch(error){console.warn('NFL kickoff status temporarily unavailable:',error);}
       // Game status distinguishes a started zero from a pre-kickoff zero.
       // Nonzero Sleeper points prove a player has started even if NFL data lags.
       liveActuals=window.figPlayoffLivePoints.getLiveOverrides({
         matchups:currentWeekLineups,roster:Object.values(lineupPlayerMetadata),scoreboard,season:year
       });
       // Shared estimate consumed by both the simulator and the drilldown.
       Object.keys(liveActuals).forEach(function(pid){
         var score=forecastPlayers[pid],pregame=Number.isFinite(props[pid])?props[pid]:
           score&&Number(score.games)>0?score.projection:0;
         liveActuals[pid].expected=window.figPlayoffLivePoints.projectedContribution(
           pregame===null||pregame===undefined?null:pregame,liveActuals[pid]
         );
       });
     }
     var adjustments=window.figPlayoffLineupModel.calculate({
       year:year,week:firstWeek,matchups:currentWeekLineups,playerScores:snapshot,
       liveOverrides:Object.assign(expectedOverrides,liveActuals),
       allowIncomplete:firstWeek>END||lineupSource==='ROSTER SNAPSHOT'
     });
     if(Object.keys(adjustments).length!==standings.length)return;
     lineupSnapshot=snapshot;lineupAdjustments=adjustments;
     var scoreStates=lineupSource==='LIVE'&&window.figPlayoffScoreBounds?
       window.figPlayoffScoreBounds.scoreStates(currentWeekLineups,liveActuals):{};
     standings.forEach(function(t){
       var s=strength[t.id],result=adjustments[t.id];
       if(!result.available)return;
       // The pregame 70%-of-lineup adjustment is a historical anchor, not
       // an ongoing cap on actual points scored during NFL games.
       var pregameDelta=Number(result.pregameDelta);
       if(!Number.isFinite(pregameDelta))pregameDelta=result.delta;
       var pregameMean=clamp(s.mean+pregameDelta,35,300);
       var starters=currentWeekLineups.find(function(r){return +r.roster_id===t.id;});
       var forecast=window.figPlayoffLiveForecast&&starters?
         window.figPlayoffLiveForecast.estimate({
           pregameMean:pregameMean,baselineSD:s.sd,starterTotal:result.starterTotal,
           starters:result.starters,players:forecastPlayers,live:liveActuals,
           actualSum:result.liveActualSum
         }):null;
       s.lineupDelta=pregameDelta;
       s.pregameWeekMean=pregameMean;
       s.weekMean=forecast?forecast.mean:pregameMean;
       // Matchup odds use the actual ten-starter expected final score, not
       // the historical team-blended mean (kept for pre-Sunday context).
       s.weekExpected=result.starterTotal;
       // Update future team strength using the same 70/30 starter total used
       // for current-week odds, without altering completed historical games.
       s.futureMean=window.figPlayoffWeeklyOdds&&window.figPlayoffWeeklyOdds.projectedModelMean?
         window.figPlayoffWeeklyOdds.projectedModelMean({
           completedScores:s.completedScores,currentEstimate:s.weekExpected
         }):null;
       s.weekSd=forecast?forecast.sd:s.sd;
       s.weekProgress=forecast?forecast.progress:0;
       // Preserve earned points from Sleeper, independently from a team's
       // blended full-game mean and its still-uncertain scoring deviation.
       s.weekScoreState=scoreStates[t.id]||null;
       lineupActive=true;lineupActiveCount++;
     });
   }catch(error){
     console.warn('Starter-informed playoff projection unavailable:',error);
   }
 }
 function usableStarterSlots(row){
    var ids=row&&Array.isArray(row.starters)?row.starters:[];
    if(!ids.length||ids.length>10)return false;
    var filled=ids.filter(function(id){
      return id!==null&&id!==undefined&&!['','0','null','undefined'].includes(String(id).trim().toLowerCase());
    }).map(String);
    return new Set(filled).size===filled.length;
  }
  async function loadSchedule(){
   currentWeekLineups=null;lineupSource=null;
   // Hourly published Sleeper roster snapshot is a verified fallback if
   // browser-to-Sleeper matchup requests are unavailable or incomplete.
   try{await load(['currentRoster']);}catch(error){console.warn('Current roster snapshot unavailable:',error);}
   weeks={};sources={};
   for(var w=firstWeek;w<=END;w++){weeks[w]=null;sources[w]='missing';}
   if(firstWeek>END){
     if(!roundGames.length){await applyCurrentLineups();return;}
     weeks[firstWeek]=roundGames.map(function(g){return [g.a,g.b];});
     sources[firstWeek]='bracket';
   }
   await Promise.all(Object.keys(weeks).map(async function(k){
     var w=+k,pairs=null;
     try{
       var response=await fetch('https://api.sleeper.app/v1/league/'+encodeURIComponent(leagueId)+'/matchups/'+w,{cache:'no-store'});
       if(!response.ok)throw Error('HTTP '+response.status);
       var rows=await response.json();
       if(firstWeek>END){
         currentWeekLineups=playoffRows(rows);
         if(currentWeekLineups)lineupSource='LIVE';
         return;
       }
       pairs=parseSleeper(rows);
       if(w===firstWeek&&modelWeekIsReady()&&pairs&&
         rows.every(usableStarterSlots)){
         currentWeekLineups=rows;lineupSource='LIVE';
       }
     }catch(e){console.warn('Sleeper schedule Week '+w+': '+e.message);}
     if(firstWeek>END)return;
       if(pairs){weeks[w]=pairs;sources[w]='sleeper';}
     else if(validPairs(customSchedule[w])){weeks[w]=customSchedule[w];sources[w]='manual';}
   }));
   if(!currentWeekLineups&&modelWeekIsReady()){
     var grouped={},snapshot=(DATA.currentRoster||[]).filter(function(r){
       return +r.season===year&&String(r.league_id)===leagueId&&r.is_starter===true;
     });
     snapshot.forEach(function(r){
       var id=+r.franchise_id;
       if(!grouped[id])grouped[id]=[];
       grouped[id].push(r);
     });
     var backup=standings.map(function(t){
       var starters=Array(10).fill(null);
        (grouped[t.id]||[]).forEach(function(entry){
          var index=Number(entry.lineup_order)-1;
          if(Number.isInteger(index)&&index>=0&&index<10)starters[index]=String(entry.player_id);
        });
        return {roster_id:t.id,starters:starters};
     });
     if(backup.length===10&&backup.some(function(r){
       return r.starters.some(function(pid){return pid!==null;});
     })){
       currentWeekLineups=backup;lineupSource='ROSTER SNAPSHOT';
     }
   }
   await applyCurrentLineups();
 }
 // Refresh live scores without refetching the remaining regular-season schedule.
 async function pollCurrentMatchup(){
   // Keep main playoff odds and team forecasts current too. Avoid rebuilding
   // the What-If editor while someone is typing or editing their schedule.
   if(matchupPolling||!root||!root.isConnected||
      document.hidden||!modelWeekIsReady()||
      !location.hash.startsWith('#/playoff-calculator')||
      !['matchup','main','team','bracket'].includes(routeMode))return;
   matchupPolling=true;
   try{
     // Advance an open calculator only after the archive confirms a title-path result.
     if(firstWeek>END&&Date.now()>=nextArchiveCheck){
       nextArchiveCheck=Date.now()+300000;
       try{
         var archiveResponse=await fetch('data/all_games.json',{cache:'no-store'});
         if(archiveResponse.ok){
           var updated=await archiveResponse.json();
           if(Array.isArray(updated)&&updated.some(function(r){
             return +r.season===year&&r.game_type==='Postseason'&&+r.week===firstWeek&&
               roundGames.some(function(g){
                 return g.key===matchKey(firstWeek,+r.franchise_1,+r.franchise_2)&&[g.a,g.b].includes(+r.winner_franchise_id);
               });
           })&&root.isConnected&&location.hash.startsWith('#/playoff-calculator')){
             DATA.allGames=updated;
             if(routeMode==='matchup')location.hash='#/playoff-calculator';
             else await launch(routeMode,selectedTeam);
             return;
           }
         }
       }catch(error){console.warn('Playoff results refresh:',error);}
     }
     var res=await fetch('https://api.sleeper.app/v1/league/'+encodeURIComponent(leagueId)+
       '/matchups/'+firstWeek,{cache:'no-store'});
     if(!res.ok)throw Error('Sleeper HTTP '+res.status);
     var rows=await res.json();
     if(firstWeek>END)rows=playoffRows(rows);
     if(firstWeek>END?rows:parseSleeper(rows)&&rows.every(usableStarterSlots)){
       currentWeekLineups=rows;lineupSource='LIVE';
       await applyCurrentLineups();
       if(root&&root.isConnected&&location.hash.startsWith('#/playoff-calculator')){
         if(routeMode==='main'&&firstWeek<=END){
           renderOdds();
           renderBracket(oddsResults);
         }else reRender();
       }
     }
   }catch(error){console.warn('Live matchup model refresh:',error);}
   finally{matchupPolling=false;}
 }
 setInterval(pollCurrentMatchup,30000);
 document.addEventListener('visibilitychange',function(){if(!document.hidden)pollCurrentMatchup();});
 function allGames(){
   var games=[];
   for(var w=firstWeek;w<=END;w++){
     if(!weeks[w])continue;
     weeks[w].forEach(function(p){games.push({week:w,a:p[0],b:p[1],key:matchKey(w,p[0],p[1])});});
   }
   return games;
 }
 function noMissing(){for(var w=firstWeek;w<=END;w++)if(!validPairs(weeks[w]))return false;return true;}
 function rand(seed){
   var s=seed>>>0;
   return function(){s=(Math.imul(s,1664525)+1013904223)>>>0;return (s+.5)/4294967296;};
 }
 function normal(rng){
   var u=Math.max(1e-9,rng()),v=rng();
   return Math.sqrt(-2*Math.log(u))*Math.cos(6.283185307179586*v);
 }
 function playoffGame(a,b,rng,seeds){
    var x=strength[a],y=strength[b];
    var aMean=Number.isFinite(x.futureMean)?x.futureMean:x.mean;
     var bMean=Number.isFinite(y.futureMean)?y.futureMean:y.mean;
     var pa=round(Math.max(0,aMean+x.sd*normal(rng))),pb=round(Math.max(0,bMean+y.sd*normal(rng)));
    return {a:a,b:b,scoreA:pa,scoreB:pb,winner:pa>pb?a:pb>pa?b:seeds.indexOf(a)<seeds.indexOf(b)?a:b};
  }
  function drawRound(key,week,a,b,rng,seeds){
    if(completed[key])return completed[key];
    if(week!==firstWeek||firstWeek<=END)return playoffGame(a,b,rng,seeds);
    var keyId=matchKey(week,a,b);
    var score=pickScores({week:week,a:a,b:b},picked[keyId],rng);
    return {a:a,b:b,scoreA:score[0],scoreB:score[1],winner:score[0]>=score[1]?a:b};
  }
  function postSeason(seeds,rng){
    var playin=drawRound('playin',15,seeds[3],seeds[4],rng,seeds);
    var semi1=drawRound('semi1',16,seeds[0],playin.winner,rng,seeds);
    var semi2=drawRound('semi2',16,seeds[1],seeds[2],rng,seeds);
    var final=drawRound('final',17,semi1.winner,semi2.winner,rng,seeds);
    return {playin:playin,semi1:semi1,semi2:semi2,final:final,champion:final.winner};
  }
  function weeklyScoringMean(id,week){
   var s=strength[id];
   if(week!==firstWeek)return Number.isFinite(s.futureMean)?s.futureMean:s.mean;
   return window.figPlayoffWeeklyOdds?
     window.figPlayoffWeeklyOdds.expectedWeeklyMean({
       expected:s.weekExpected,simulated:s.weekMean,baseline:s.mean
     }):(Number.isFinite(s.weekExpected)?s.weekExpected:
       Number.isFinite(s.weekMean)?s.weekMean:s.mean);
 }
 function showPregameComparisons(){
   // The switch is calendar-based: noon Sunday in New York, even if the
   // earliest NFL game of the week was Thursday.
   return !(window.figPlayoffWeeklyOdds&&
     window.figPlayoffWeeklyOdds.sundayNoonEastern({year:year,week:firstWeek}));
 }
 function pickScores(g,locked,rng){
   var a=strength[g.a],b=strength[g.b],pa,pb;
   var aMean=weeklyScoringMean(g.a,g.week);
   var bMean=weeklyScoringMean(g.b,g.week);
   var aSd=g.week===firstWeek&&Number.isFinite(a.weekSd)?a.weekSd:a.sd;
   var bSd=g.week===firstWeek&&Number.isFinite(b.weekSd)?b.weekSd:b.sd;
   if(locked && Number.isFinite(+locked.aPts) && Number.isFinite(+locked.bPts) && locked.aPts!==null && locked.bPts!==null){
     return [Number(locked.aPts),Number(locked.bPts)];
   }
   var attempts=locked&&locked.winner?40:1;
   for(var x=0;x<attempts;x++){
     pa=aSd===0?aMean:Math.max(0,aMean+aSd*normal(rng));
     pb=bSd===0?bMean:Math.max(0,bMean+bSd*normal(rng));
     if(g.week===firstWeek&&window.figPlayoffScoreBounds){
       pa=window.figPlayoffScoreBounds.sample({
         mean:pa,sd:0,state:a.weekScoreState,rng:rng,normal:normal
       });
       pb=window.figPlayoffScoreBounds.sample({
         mean:pb,sd:0,state:b.weekScoreState,rng:rng,normal:normal
       });
     }
     if(!locked||!locked.winner||(locked.winner===g.a&&pa>pb)||(locked.winner===g.b&&pb>pa))break;
   }
   if(locked&&locked.winner){
     if(locked.winner===g.a&&pa<=pb){pa=Math.max(pa,pb+1);}
     else if(locked.winner===g.b&&pb<=pa){pb=Math.max(pb,pa+1);}
   }
   return [round(pa),round(pb)];
 }
 function baseRows(){
   return standings.map(function(t){return {id:t.id,wins:t.wins,losses:t.losses,ties:t.ties,pf:t.pf};});
 }
 function standingsSort(a,b){return (b.wins+b.ties*.5)-(a.wins+a.ties*.5)||b.pf-a.pf||a.id-b.id;}
 function runOdds(){
   if(!noMissing())return null;
   var games=allGames(),results={},impacts={};
    games.forEach(function(g){impacts[g.key]={key:g.key,a:g.a,b:g.b,week:g.week,count:[0,0],made:[{},{}],bye:[{},{}],one:[{},{}],locked:!!(picked[g.key]&&picked[g.key].winner)};});
   standings.forEach(function(t){results[t.id]={id:t.id,playoffs:0,bye:0,one:0,champ:0,w:0,pf:0,path:{},seeds:[0,0,0,0,0,0,0,0,0,0]};});
   var rng=rand(0xC0FFEE+firstWeek*31),titleRng=rand(0xFACEB00C+firstWeek*17);
   for(var n=0;n<N;n++){
     var rows=baseRows(),lookup={},roundWinners=[];rows.forEach(function(t){lookup[t.id]=t;});
     for(var g=0;g<games.length;g++){
       var match=games[g],pts=pickScores(match,picked[match.key],rng);
       var a=lookup[match.a],b=lookup[match.b];
       a.pf+=pts[0];b.pf+=pts[1];
       if(pts[0]>pts[1]){a.wins++;b.losses++;roundWinners.push({key:match.key,side:0});}
       else if(pts[1]>pts[0]){b.wins++;a.losses++;roundWinners.push({key:match.key,side:1});}
       else {a.ties++;b.ties++;}
     }
     rows.sort(standingsSort);
     var title=postSeason(rows.slice(0,SPOTS).map(function(t){return t.id;}),titleRng);
     results[title.champion].champ++;
     var seeds={};
     rows.forEach(function(t,i){seeds[t.id]=i;
       var r=results[t.id];
       if(i<SPOTS)r.playoffs++;
       if(i<BYES)r.bye++;
       if(i===0)r.one++;
       r.seeds[i]++;
       var remainingWins=t.wins-teamById[t.id].wins;
       var pathKey=String(remainingWins);
       var outcome=r.path[pathKey]||(r.path[pathKey]={samples:0,made:0,bye:0});
       outcome.samples++;if(i<SPOTS)outcome.made++;if(i<BYES)outcome.bye++;
       r.w+=t.wins+t.ties*.5;
       r.pf+=t.pf;
     });
     roundWinners.forEach(function(w){
       var x=impacts[w.key];if(x.locked)return;
       var side=w.side;x.count[side]++;
       standings.forEach(function(t){var id=t.id,i=seeds[id];if(i<SPOTS)x.made[side][id]=(x.made[side][id]||0)+1;if(i<BYES)x.bye[side][id]=(x.bye[side][id]||0)+1;if(i===0)x.one[side][id]=(x.one[side][id]||0)+1;});
     });
   }
   Object.defineProperty(results,'_impacts',{value:impacts,enumerable:false});
   Object.values(results).forEach(function(x){x.playoffs/=N;x.bye/=N;x.one/=N;x.champ/=N;x.w/=N;x.pf/=N;x.seeds=x.seeds.map(function(v){return v/N;});});
   return results;
 }
 function missingWeeks(){
   return Object.keys(weeks).filter(function(k){return !weeks[k];}).map(Number);
 }
 function projectedTable(result){
   var rs=standings.map(function(t){var r=result&&result[t.id];return {id:t.id,w:r?r.w:t.wins+t.ties*.5,pf:r?r.pf:t.pf,playoffs:r?r.playoffs:0,bye:r?r.bye:0,one:r?r.one:0,champ:r?r.champ:0};}).sort(function(a,b){return b.w-a.w||b.pf-a.pf;});
   return rs;
 }
 function modelCacheKey(){
    return lineupActive?standings.map(function(t){
      var s=strength[t.id];
      return JSON.stringify([s.weekExpected,s.weekMean,s.weekSd,s.futureMean,s.weekScoreState]);
    }).join('|'):'season';
  }
  function oddsForCurrentScenario(){
   if(!noMissing()){oddsResults=null;return null;}
   var key=JSON.stringify(picked)+'|'+JSON.stringify(weeks)+'|'+firstWeek+'|'+
     modelCacheKey();
   if(lastOddsKey!==key||!cachedOdds){cachedOdds=runOdds();lastOddsKey=key;}
   oddsResults=cachedOdds;return cachedOdds;
 }
 function quickStats(id){
   var t=teamById[id],s=strength[id];
   var opp=allGames().filter(function(g){return g.a===id||g.b===id;}).map(function(g){return {week:g.week,id:g.a===id?g.b:g.a};});
   var oppAvg=opp.reduce(function(sum,o){return sum+weeklyScoringMean(o.id,o.week);},0)/Math.max(1,opp.length);
   return {team:t,model:s,opp:opp,oppAvg:oppAvg};
 }
 function scenarioRecords(){
   // Only explicitly selected winners count here. AUTO is simulated for odds
   // but must never turn an unplayed game into a displayed W–L result.
   var records={};
   standings.forEach(function(t){records[t.id]={wins:t.wins,losses:t.losses,ties:t.ties,picks:0};});
   allGames().forEach(function(game){
     var chosen=picked[game.key],winner=chosen&&Number(chosen.winner);
     if(winner!==game.a&&winner!==game.b)return;
     var loser=winner===game.a?game.b:game.a;
     records[winner].wins++;records[loser].losses++;
     records[winner].picks++;records[loser].picks++;
   });
   return records;
 }
 function pctCell(n){return '<strong>'+pc(n)+'</strong><span class="pcl-odds-track"><span style="width:'+Math.max(0,Math.min(100,n*100))+'%"></span></span>';}
 function livePFUnderway(){
   return !!(window.figPlayoffPFView&&window.figPlayoffPFView.liveWeekUnderway({
     lineupActive:lineupActive,activeWeek:activeSleeperWeek,
     verifiedNextWeek:firstWeek,liveActuals:liveActuals
   }));
 }
 function currentWeekProjectedPF(id){
   var game=allGames().find(function(g){return g.week===firstWeek&&(g.a===id||g.b===id);});
   var chosen=game&&picked[game.key],a=chosen&&chosen.aPts,b=chosen&&chosen.bPts;
   // If both points are explicitly entered, reflect the identical override
   // used by pickScores, rather than showing a conflicting PF estimate.
   if(chosen&&a!==null&&a!==undefined&&b!==null&&b!==undefined&&
      Number.isFinite(+a)&&Number.isFinite(+b))return id===game.a?+a:+b;
   return weeklyScoringMean(id,firstWeek);
 }
 function renderOdds(){
   var wrap=root.querySelector('#pclOdds');
   var missing=missingWeeks();
   if(missing.length){
     wrap.innerHTML='<div class="pcl-warning"><strong>Schedule still needed</strong><p>Missing matchup data for Week'+(missing.length===1?' ':'s ')+missing.join(', ')+'. Complete those weeks in the What-If Calculator to enable accurate, schedule-based odds.</p></div>';
     oddsResults=null;return;
   }
   oddsForCurrentScenario();
   var scenario=scenarioRecords(),pickedMatchups=allGames().filter(function(g){return picked[g.key]&&(Number(picked[g.key].winner)===g.a||Number(picked[g.key].winner)===g.b);}).length;
   var livePF=livePFUnderway();
   var ranked=projectedTable(oddsResults).slice().sort(function(a,b){return b.playoffs-a.playoffs||b.w-a.w;});
   var body=ranked.map(function(r){
     var t=teamById[r.id],s=strength[r.id],record=scenario[r.id];
     var label=record.wins+'–'+record.losses+(record.ties?'–'+record.ties:'');
     var displayedRecord=record.picks?
       '<span class="pcl-scenario-record"><strong>'+label+'</strong><small>'+record.picks+' picked</small></span>':label;
     var estimate=livePF?currentWeekProjectedPF(r.id):null;
     var pfView=window.figPlayoffPFView?
       window.figPlayoffPFView.projectedPointsFor(t.pf,estimate,livePF):null;
     var pfHtml=pfView&&pfView.includesCurrentWeek?
       '<span class="pcl-pf-projected" title="Official PF: '+fmt(pfView.official)+
       ' + Week '+firstWeek+' expected: '+fmt(pfView.projected)+'">'+
       '<strong>'+fmt(pfView.total)+'</strong><small>+'+fmt(pfView.projected)+
       ' W'+firstWeek+' est.</small></span>':fmt(t.pf);
     return '<tr class="pcl-clickable-row" data-team-row="'+r.id+'" role="link" tabindex="0" aria-label="Open '+safe(t.name)+' playoff path">'+
       '<td><span class="pcl-team-btn">'+img(r.id)+'<span>'+safe(t.name)+'</span></span></td>'+
       '<td>'+displayedRecord+'</td><td class="pcl-pf-column">'+pfHtml+'</td><td>'+pc(s.allPlay)+'</td>'+
       '<td class="pcl-prob">'+pctCell(r.playoffs)+'</td><td class="pcl-prob">'+pctCell(r.bye)+'</td>'+ 
        '<td class="pcl-prob">'+pctCell(r.one)+'</td><td class="pcl-prob pcl-title-odds">'+pctCell(r.champ)+'</td>'+
       '<td>'+r.w.toFixed(1)+'</td></tr>';
   }).join('');
   wrap.innerHTML='<div class="pcl-table-wrap"><table class="pcl-table"><thead><tr><th>TEAM</th><th>W–L</th><th>'+(livePF?'PROJ PF':'PF')+'</th><th>ALL-PLAY</th><th>PLAYOFFS</th><th>TOP-3 BYE</th><th>1 SEED</th><th>CHAMPION</th><th>PROJ W</th></tr></thead><tbody>'+body+'</tbody></table></div>'+
      '<div class="pcl-legend">'+(livePF?'<strong>PROJ PF</strong> = finalized PF + W'+firstWeek+' expected score · Current week counted once in playoff tiebreakers. Official records unchanged. ':'')+(pickedMatchups?'WHAT-IF · '+pickedMatchups+' picked · ':'')+N.toLocaleString()+' simulations'+(firstWeek<=END?' · W'+firstWeek+' LINEUPS '+(lineupActive?lineupActiveCount+'/10 · '+modelLineupLabel()+' · '+year+' PLAYER 70/30 · CURRENT ESTIMATE INCLUDED IN FUTURE WEEKS AND TITLE ODDS':'UNAVAILABLE · TEAM MODEL ONLY'):'')+'</div>';
  }
  function renderBracket(result){
    var holder=root.querySelector('#pclBracket');
    if(!result){holder.innerHTML='<div class="pcl-warning">Complete the remaining schedule to project the bracket.</div>';return;}
    var rs=projectedTable(result);
    var slot=function(i){var t=rs[i];return '<div class="pcl-bracket-team"><span class="pcl-seed">#'+(i+1)+'</span>'+img(t.id)+'<b>'+safe(name(t.id))+'</b></div>';};
    holder.innerHTML='<a class="pcl-bracket-entry" href="#/playoff-calculator/bracket" aria-label="Open playoff simulator"><div class="pcl-bracket">'+
      '<div class="pcl-bracket-round"><span class="pcl-round-label">W15 · PLAY-IN</span><div class="pcl-bracket-pair">'+slot(3)+'<em>vs</em>'+slot(4)+'</div></div>'+
      '<div class="pcl-bracket-round"><span class="pcl-round-label">W16 · SEMIFINALS</span><div class="pcl-bracket-pair">'+slot(0)+'<em>vs</em><span class="pcl-bracket-unknown">PLAY-IN WINNER</span></div><div class="pcl-bracket-pair">'+slot(1)+'<em>vs</em>'+slot(2)+'</div></div>'+
      '<div class="pcl-bracket-round"><span class="pcl-round-label">W17 · TITLE GAME</span><div class="pcl-bracket-pair"><span class="pcl-bracket-unknown">SEMIFINAL WINNER</span><em>vs</em><span class="pcl-bracket-unknown">SEMIFINAL WINNER</span></div></div>'+
      '</div><div class="pcl-bracket-open">OPEN PLAYOFF SIMULATOR →</div></a>';
  }
  function bracketState(seeds){
    var pick=function(key,options){if(completed[key])return completed[key].winner;var p=+bracketPicks[key];return options.indexOf(p)>=0?p:null;};
    var playin=pick('playin',[seeds[3],seeds[4]]);
    var semi1=playin?pick('semi1',[seeds[0],playin]):null;
    var semi2=pick('semi2',[seeds[1],seeds[2]]);
    var final=semi1&&semi2?pick('final',[semi1,semi2]):null;
    return {playin:playin,semi1:semi1,semi2:semi2,final:final};
  }
  function bracketMatch(label,key,a,b,winner,seeds){
    if(!a||!b)return '<div class="pcl-sim-match pcl-sim-pending"><span class="pcl-sim-match-label">'+label+'</span><b>AWAITING PREVIOUS ROUND</b></div>';
    var sc=completed[key]||bracketScores[key],show=sc&&sc.a===a&&sc.b===b&&sc.winner===winner;
    var slot=function(id,points){
      var chosen=winner===id;
      return '<button type="button" '+(completed[key]?'disabled ':'')+' class="pcl-sim-team'+(chosen?' pcl-sim-winner':'')+'" data-bracket-round="'+key+'" data-bracket-winner="'+id+'" aria-pressed="'+chosen+'">'+
        '<span class="pcl-sim-seed">#'+(seeds.indexOf(id)+1)+'</span>'+img(id)+'<strong>'+safe(name(id))+'</strong>'+
        (show?'<span class="pcl-sim-points">'+fmt(points)+'</span>':'')+
        (chosen?'<span class="pcl-sim-check">✓</span>':'')+'</button>';
    };
    return '<div class="pcl-sim-match"><span class="pcl-sim-match-label">'+label+'</span>'+
      slot(a,sc&&sc.scoreA)+'<span class="pcl-sim-vs">VS</span>'+slot(b,sc&&sc.scoreB)+'</div>';
  }
  // A drawn bracket is a snapshot of the What-If schedule used to create
  // it; changing those picks invalidates the simulated playoff entrants.
  function bracketScenarioKey(){
    return JSON.stringify(picked)+'|'+JSON.stringify(weeks)+'|'+firstWeek+'|'+modelCacheKey();
  }
  function renderPlayoffSim(){
    var result=oddsForCurrentScenario();
    if(!result){root.innerHTML='<a class="pcl-route-back" href="#/playoff-calculator">← PLAYOFF CALCULATOR</a>'+
      '<div class="pcl-warning">Complete remaining regular-season matchups to simulate playoff qualification.</div>';return;}
    if(bracketSeason&&(!Array.isArray(bracketSeason.seeds)||bracketSeason.seeds.length!==SPOTS||
       !Array.isArray(bracketSeason.standings)||bracketSeason.standings.length!==10||
       bracketSeason.sourceKey!==bracketScenarioKey())){
      bracketSeason=null;bracketPicks={};bracketScores={};saveBracket();
    }
    var simulated=!!bracketSeason;
    var seeds=simulated?bracketSeason.seeds:
      projectedTable(result).slice(0,SPOTS).map(function(t){return t.id;});
    var s=bracketState(seeds),champ=s.final;
    var teamsHtml=simulated?
      '<section class="pcl-sim-standings"><div class="pcl-sim-standings-head">'+
        '<h3>SIMULATED REGULAR-SEASON FINISH</h3><span>WINS · POINTS FOR TIEBREAKER</span></div>'+
        '<div class="pcl-sim-standings-list">'+bracketSeason.standings.map(function(t,i){
          return '<div class="pcl-sim-standing'+(t.qualifies?' pcl-sim-qualified':' pcl-sim-eliminated')+'">'+
            '<span class="pcl-sim-standing-rank">'+(i+1)+'</span>'+img(t.id)+
            '<strong>'+safe(name(t.id))+'</strong>'+
            '<span class="pcl-sim-standing-record">'+t.wins+'–'+t.losses+(t.ties?'–'+t.ties:'')+'</span>'+
            '<span class="pcl-sim-standing-pf">'+fmt(t.pf)+' PF</span>'+
            '<small>'+(t.qualifies?(i<3?'TOP-3 BYE':'PLAYOFFS'):'MISSED')+'</small></div>';
        }).join('')+'</div></section>':
      '';
    root.innerHTML='<a class="pcl-route-back" href="#/playoff-calculator">← PLAYOFF CALCULATOR</a>'+
      '<section class="pcl-sim-header"><div><div class="pcl-kicker">'+year+' · '+(firstWeek>END?'FINAL SEEDS':simulated?'SIMULATED SEEDS':'PROJECTED SEEDS')+'</div><h2>PLAYOFF SIMULATOR</h2></div>'+
      '<div class="pcl-sim-actions"><button type="button" class="pcl-primary" data-bracket-run="1">SIMULATE PLAYOFFS</button><button type="button" data-bracket-reset="1">RESET BRACKET</button></div></section>'+
      teamsHtml+
      (champ?'<div class="pcl-sim-champion">'+img(champ,'pcl-sim-champion-photo')+
        '<div><small>'+(completed.final?'CHAMPION':'YOUR CHAMPION')+'</small><strong>'+safe(name(champ))+'</strong></div><span>#'+(seeds.indexOf(champ)+1)+' SEED</span></div>':'')+
      '<div class="pcl-sim-bracket">'+
      '<section class="pcl-sim-round"><h3>WEEK 15 <span>PLAY-IN</span></h3>'+
      bracketMatch('#4 VS #5','playin',seeds[3],seeds[4],s.playin,seeds)+
      '<div class="pcl-sim-byes">BYES · #1 '+safe(name(seeds[0]))+' · #2 '+safe(name(seeds[1]))+' · #3 '+safe(name(seeds[2]))+'</div></section>'+
      '<section class="pcl-sim-round"><h3>WEEK 16 <span>SEMIFINALS</span></h3>'+
      bracketMatch('SEMIFINAL 1','semi1',seeds[0],s.playin,s.semi1,seeds)+
      bracketMatch('SEMIFINAL 2','semi2',seeds[1],seeds[2],s.semi2,seeds)+'</section>'+
      '<section class="pcl-sim-round"><h3>WEEK 17 <span>CHAMPIONSHIP</span></h3>'+
      bracketMatch('TITLE GAME','final',s.semi1,s.semi2,s.final,seeds)+'</section></div>';
  }
  function runBracketOnce(){
    if(!oddsForCurrentScenario()||!window.figPlayoffSeasonDraw)return;
    var rng=rand((Date.now()^Math.floor(Math.random()*4294967296))>>>0);
    // Use the very same week-by-week score sampling as the 8,000-run odds
    // model: lineups, live earned-score bounds, all What-If picks and PF.
    var finish=window.figPlayoffSeasonDraw.simulateSeason({
      standings:baseRows(),games:allGames(),
      scoreGame:function(g){return pickScores(g,picked[g.key],rng);}
    });
    var sim=postSeason(finish.seeds,rng);
    bracketSeason={seeds:finish.seeds,standings:finish.standings,
      sourceKey:bracketScenarioKey()};
    bracketPicks={playin:sim.playin.winner,semi1:sim.semi1.winner,semi2:sim.semi2.winner,final:sim.final.winner};
    bracketScores={playin:sim.playin,semi1:sim.semi1,semi2:sim.semi2,final:sim.final};
    saveBracket();renderPlayoffSim();
  }
  function renderTeamDetails(){
   // The main calculator only needs a compact summary. Full path and seeding
   // scenarios live on the team's dedicated playoff page.
   var wrap=root.querySelector('#pclTeamDetails'),s=quickStats(selectedTeam),r=oddsResults&&oddsResults[selectedTeam];
   var chooser=root.querySelector('#pclTeamSelect');if(chooser)chooser.value=String(selectedTeam);
   var next=s.opp.slice(0,3).map(function(x){return '<span class="pcl-opponent">W'+x.week+' '+safe(name(x.id))+'</span>';}).join('');
   wrap.innerHTML='<div class="pcl-quick-outlook"><div class="pcl-detail-head">'+img(selectedTeam,'pcl-detail-avatar')+
     '<div><strong>'+safe(name(selectedTeam))+'</strong><span>'+s.team.wins+'–'+s.team.losses+' · '+fmt(s.team.pf)+' PF</span></div></div>'+
     '<div class="pcl-quick-stats"><span><small>PLAYOFFS</small><b>'+(r?pc(r.playoffs):'–')+'</b></span>'+
     '<span><small>TOP-3 BYE</small><b>'+(r?pc(r.bye):'–')+'</b></span>'+
     '<span><small>1 SEED</small><b>'+(r?pc(r.one):'–')+'</b></span>'+ 
      '<span><small>CHAMPION</small><b>'+(r?pc(r.champ):'–')+'</b></span>'+ 
      '<span><small>LAST 3 AVG</small><b>'+fmt(s.model.recent)+'</b></span>'+
     '<span><small>ALL-PLAY</small><b>'+pc(s.model.allPlay)+'</b></span></div>'+
     '<a class="pcl-path-link" href="#/playoff-calculator/team/'+selectedTeam+'">FULL PLAYOFF PATH →</a></div>'+
     '<div class="pcl-quick-upcoming"><b>NEXT OPPONENTS</b>'+ (next||'<span>Regular season complete</span>')+'</div>';
 }
 // Matchups are simulated directly against scheduled opponents; the formula
 // below is only a concise head-to-head difficulty estimate for the team page.
 function modelMatchWinChance(a,b,week){
   var ax=strength[a],bx=strength[b];
   var aMean=weeklyScoringMean(a,week),bMean=weeklyScoringMean(b,week);
   var diff=aMean-bMean;
   var asd=week===firstWeek&&Number.isFinite(ax.weekSd)?ax.weekSd:ax.sd;
   var bsd=week===firstWeek&&Number.isFinite(bx.weekSd)?bx.weekSd:bx.sd;
   var spread=Math.sqrt(asd*asd+bsd*bsd);
   if(week===firstWeek&&window.figPlayoffScoreBounds&&
      (ax.weekScoreState||bx.weekScoreState)){
     var conditional=window.figPlayoffScoreBounds.winChance({
       a:ax.weekScoreState,b:bx.weekScoreState,
       aMean:aMean,bMean:bMean,
       aSd:asd,bSd:bsd,seed:0xD00DFEED+week*31+a*101+b
     });
     if(conditional!==null)return conditional;
   }
   if(spread<1e-8)return diff>0?1:diff<0?0:0.5;
   return 1/(1+Math.exp(-1.7*diff/spread));
 }

 function implicationCard(entry,own){
   var g=entry.game,lock=picked[g.key]||{};
   var labels='<span class="pcl-implication-branch">'+safe(name(g.a))+' WIN: <b>'+pc(entry.forA)+'</b></span>'+
     '<span class="pcl-implication-branch">'+safe(name(g.b))+' WIN: <b>'+pc(entry.forB)+'</b></span>';
   var participantImpact=!own?'<div class="pcl-other-impact"><span class="pcl-other-impact-heading">HOW THIS AFFECTS THEIR '+safe(entry.metricLabel)+'</span>'+
     entry.participants.map(function(p){
       return '<div class="pcl-other-impact-team"><strong>'+safe(name(p.id))+'</strong>'+
         '<span>WIN <b>'+pc(p.win)+'</b></span><span>LOSS <b>'+pc(p.loss)+'</b></span>'+
         '<span class="pcl-other-impact-swing">'+(100*p.swing).toFixed(1)+' pp swing</span></div>';
     }).join('')+'</div>':'';
   return '<article class="pcl-implication"><div class="pcl-implication-top">'+
     '<span class="pcl-implication-week">W'+g.week+'</span>'+
     '<span class="pcl-implication-teams">'+img(g.a)+safe(name(g.a))+'<em>vs</em>'+img(g.b)+safe(name(g.b))+'</span>'+
     '<span class="pcl-implication-swing"><b>'+(100*entry.swing).toFixed(1)+' pp</b>'+
     '<small>'+safe(entry.metricLabel)+' · '+safe(name(selectedTeam).toUpperCase())+'</small></span></div>'+
     participantImpact+
     '<div class="pcl-implication-bottom"><div class="pcl-implication-context">'+labels+'</div>'+
     '<div class="pcl-implication-picks"><button data-key="'+g.key+'" data-winner="'+g.a+'" class="'+(lock.winner===g.a?'pcl-choice-on':'')+'">'+safe(name(g.a))+'</button>'+
     '<button data-key="'+g.key+'" data-winner="'+g.b+'" class="'+(lock.winner===g.b?'pcl-choice-on':'')+'">'+safe(name(g.b))+'</button>'+
     '<button data-auto="'+g.key+'" class="'+(!lock.winner?'pcl-choice-on':'')+'">AUTO</button></div></div></article>';
 }
 function renderTeamRoute(){
   var s=quickStats(selectedTeam),t=s.team,all=oddsForCurrentScenario(),r=all&&all[selectedTeam];
   var remaining=Math.max(0,END-firstWeek+1),paths=r&&r.path;
   var modeled=r?'<div class="pcl-route-chances">'+
     '<div><small>MAKE PLAYOFFS</small><strong>'+pc(r.playoffs)+'</strong></div>'+
     '<div><small>TOP-3 BYE</small><strong>'+pc(r.bye)+'</strong></div>'+
     '<div><small>FIRST SEED</small><strong>'+pc(r.one)+'</strong></div>'+ 
      '<div><small>CHAMPION</small><strong>'+pc(r.champ)+'</strong></div>'+
     '<div><small>PROJECTED WINS</small><strong>'+r.w.toFixed(1)+'</strong></div></div>':
     '<div class="pcl-warning">Official standings are available, but some future matchups are missing. Use the main What-If Calculator to complete the schedule and enable accurate odds.</div>';
   var pathRows='',likely=null,likelyProb=null,mostCommon=null;
   if(r){
     for(var w=0;w<=remaining;w++){
       var p=paths[String(w)],enough=p&&p.samples>=15,playoffs=enough?p.made/p.samples:null;
       if(enough&&playoffs>=.5&&likely===null){likely=w;likelyProb=playoffs;}
       if(!mostCommon||(p&&p.samples>mostCommon.samples))mostCommon={w:w,samples:p?p.samples:0};
       pathRows+='<tr><td><b>'+w+'</b> of '+remaining+'</td><td>'+(t.wins+w)+'–'+(t.losses+remaining-w)+'</td>'+
         '<td>'+(p?pc(p.samples/N):'–')+'</td>'+
         '<td>'+(enough?'<span class="pcl-route-likelihood">'+pc(playoffs)+'<i style="width:'+Math.round(playoffs*100)+'%"></i></span>':'–')+'</td>'+
         '<td>'+(enough?pc(p.bye/p.samples):'–')+'</td></tr>';
     }
   }
   var insights=r?'<div class="pcl-road-insights">'+
     '<span><small>PROJECTED REMAINING WINS</small><b>'+(r.w-t.wins).toFixed(1)+' / '+remaining+'</b></span>'+
     '<span><small>50%+ PLAYOFF CHANCE</small><b>'+(likely===null?'No qualifying sample':likely+' more win'+(likely===1?'':'s'))+'</b></span>'+
     '<span><small>MOST COMMON FINISH</small><b>'+(t.wins+(mostCommon?mostCommon.w:0))+'–'+(t.losses+remaining-(mostCommon?mostCommon.w:0))+'</b></span></div>':'';
   var seedHtml=r?'<div class="pcl-seed-grid">'+r.seeds.slice(0,5).map(function(p,i){
      return '<span><strong>#'+(i+1)+'</strong>'+pc(p)+'</span>';
   }).join('')+'</div>':'<p class="pcl-caption">Seed odds become available when the schedule is complete.</p>';
   var leagueAvg=standings.reduce(function(a,x){return a+weeklyScoringMean(x.id,firstWeek+1);},0)/standings.length;
   var games=allGames(),schedule=s.opp.map(function(o){
     var opponent=teamById[o.id],chance=modelMatchWinChance(selectedTeam,o.id,o.week);
     var game=games.find(function(g){return g.week===o.week&&(g.a===selectedTeam||g.b===selectedTeam);});
     var lock=game&&picked[game.key]||{},selected=lock.winner===selectedTeam,against=lock.winner===o.id;
     return '<div class="pcl-route-game"><span class="pcl-route-week">W'+o.week+'</span>'+img(o.id)+
       '<span class="pcl-route-opp"><b>'+safe(opponent.name)+'</b><small>'+opponent.wins+'–'+opponent.losses+' · '+fmt(weeklyScoringMean(o.id,o.week))+' model PPG</small></span>'+
       '<span class="pcl-route-win">'+pc(chance)+'<small>'+(o.week===firstWeek&&Number.isFinite(s.model.weekMean)?'LINEUP-ADJUSTED':'MODEL WIN CHANCE')+'</small></span>'+
       '<div class="pcl-route-quick-controls"><button data-key="'+game.key+'" data-winner="'+selectedTeam+'" class="'+(selected?'pcl-choice-on':'')+'">WIN</button>'+
       '<button data-key="'+game.key+'" data-winner="'+o.id+'" class="'+(against?'pcl-choice-on':'')+'">LOSS</button>'+
       '<button data-auto="'+game.key+'" class="'+(!lock.winner?'pcl-choice-on':'')+'">AUTO</button></div></div>';
   }).join('');
   var biggest=window.figPlayoffImplicationRanking?
     window.figPlayoffImplicationRanking.rankGames(all&&all._impacts,selectedTeam):
     {own:[],others:[]};
   // Do not fill three slots with 0.0pp swings. One or both columns may be
   // missing altogether when no game changes playoff or seeding chances.
   var impactSection=(biggest.own.length||biggest.others.length)?
     '<section class="section pcl-section"><div class="pcl-section-head"><h2>BIGGEST PLAYOFF & SEEDING GAMES</h2>'+
     '<span>MEANINGFUL ODDS SWINGS</span></div>'+
     '<div class="pcl-implication-columns'+(biggest.own.length&&biggest.others.length?'':' pcl-implication-single')+'">'+
     (biggest.own.length?'<div class="pcl-implication-column"><h3>YOUR MOST IMPORTANT MATCHUPS</h3>'+
       biggest.own.map(function(o){return implicationCard(o,true);}).join('')+'</div>':'')+
     (biggest.others.length?'<div class="pcl-implication-column"><h3>OTHER GAMES TO WATCH</h3>'+
       biggest.others.map(function(o){return implicationCard(o,false);}).join('')+'</div>':'')+
     '</div><p class="pcl-caption">Shows only unpicked games changing your playoff, 1-seed or top-three bye odds by at least 1 percentage point. Current What-If picks still count toward the simulation.</p></section>':'';
   root.innerHTML='<a href="#/playoff-calculator" class="pcl-route-back">← ALL PLAYOFF ODDS</a>'+
     '<section class="pcl-route-hero"><div class="pcl-route-person">'+img(selectedTeam,'pcl-route-portrait')+
     '<div><div class="pcl-kicker">TEAM PLAYOFF OUTLOOK</div><h2>'+safe(t.name)+'</h2><p>'+t.wins+'–'+t.losses+' · '+fmt(t.pf)+' PF · '+pc(s.model.allPlay)+' ALL-PLAY</p></div></div>'+
     modeled+'</section>'+
     '<section class="section pcl-section"><div class="pcl-section-head"><h2>ROAD TO THE PLAYOFFS</h2><span>'+remaining+' GAMES LEFT · FIVE TEAMS QUALIFY</span></div>'+
     insights+
     (r?'<div class="pcl-route-table-wrap"><table class="pcl-table pcl-route-table"><thead><tr><th>WINS FROM HERE</th><th>FINAL RECORD</th><th>CHANCE OF RECORD</th><th>PLAYOFF ODDS</th><th>TOP-3 BYE</th></tr></thead><tbody>'+pathRows+'</tbody></table></div>'+
     '<p class="pcl-caption">Odds by final record are conditional estimates. “–” indicates fewer than 15 simulated finishes, not elimination or an official clinch.</p>':
     '<p class="pcl-caption">Complete the missing schedule in the main What-If Calculator to see the path by final record.</p>')+
     '<div class="pcl-route-actions"><button data-path="win">SIMULATE WINNING OUT</button><button data-path="lose">SIMULATE LOSING OUT</button><button data-path="reset">RESET '+safe(t.name).toUpperCase()+' MATCHUPS</button></div></section>'+
     impactSection+
     '<section class="section pcl-section"><div class="pcl-section-head"><h2>REMAINING SCHEDULE</h2><span>CHOOSE WIN · LOSS · AUTO DIRECTLY BELOW</span></div>'+
     '<div class="pcl-route-summary"><span>OPPONENT AVG <b>'+(s.opp.length?fmt(s.oppAvg):'–')+'</b></span><span>LEAGUE AVG <b>'+fmt(leagueAvg)+'</b></span>'+
     '<span>FUTURE MODEL PPG <b>'+fmt(Number.isFinite(s.model.futureMean)?s.model.futureMean:s.model.mean)+'</b></span>'+
     (firstWeek<=END?'<span>W'+firstWeek+' STARTERS <b>'+(Number.isFinite(s.model.weekMean)?fmt(s.model.weekMean)+' ('+(s.model.lineupDelta>=0?'+':'')+fmt(s.model.lineupDelta)+')':'NOT APPLIED')+'</b></span>':'')+'</div>'+
     '<div class="pcl-route-games">'+(schedule||'<div class="pcl-caption">No confirmed future matchups available.</div>')+'</div></section>'+
     '<section class="section pcl-section"><div class="pcl-section-head"><h2>SEED OUTLOOK</h2><span>FIRST THROUGH FIFTH SEED</span></div>'+seedHtml+
     '<div class="pcl-route-detail-stats"><span>LAST 3 AVG <b>'+fmt(s.model.recent)+'</b></span><span>SEASON AVG <b>'+fmt(s.model.season)+'</b></span>'+
     '<span>ALL-PLAY <b>'+pc(s.model.allPlay)+'</b></span></div></section>'+
     '<a class="pcl-path-link pcl-bottom-cta" href="#/playoff-calculator">ALL-TEAM PLAYOFF ODDS →</a>'+
     '<p class="pcl-caption">Odds are estimates. Only finalized games count.</p>';
 }
 function renderWeeks(){
   var controls=root.querySelector('#pclWeeks');
   if(!controls)return;
   controls.innerHTML=Object.keys(weeks).map(function(w){
     return '<button type="button" class="'+(+w===selectedWeek?'pcl-week-active':'')+'" data-week="'+w+'">W'+w+(weeks[w]?'':' !')+'</button>';
   }).join('')||'<span class="pcl-caption">Regular season is complete.</span>';
   var holder=root.querySelector('#pclGames'),pairs=weeks[selectedWeek];
   if(!pairs){
     holder.innerHTML='<div class="pcl-warning"><strong>Week '+selectedWeek+' schedule unavailable</strong><p>Sleeper has not exposed matchup pairs. Enter this week’s five games below to use them for the odds model.</p></div>'+scheduleEditor();
     return;
   }
   var rows=pairs.map(function(pair){
     var a=+pair[0],b=+pair[1],key=matchKey(selectedWeek,a,b),lock=picked[key]||{};
     var status=lock.winner===a?'pcl-choice-on':'',statusB=lock.winner===b?'pcl-choice-on':'';
     var inspect=selectedWeek===firstWeek&&modelWeekIsReady();
     var href='#/playoff-calculator/matchup/'+key;
     return '<div class="pcl-match-entry"><div class="pcl-match'+(a===selectedTeam||b===selectedTeam?' pcl-match-featured':'')+'">'+
       '<button type="button" class="pcl-side '+status+'" data-key="'+key+'" data-winner="'+a+'" aria-pressed="'+(lock.winner===a)+'">'+img(a)+'<span>'+safe(name(a))+'</span></button>'+
       (inspect?'<a class="pcl-vs pcl-vs-link" href="'+href+'" aria-label="View Week '+selectedWeek+' starter model for '+safe(name(a))+' versus '+safe(name(b))+'">VS</a>':'<span class="pcl-vs">VS</span>')+
       '<button type="button" class="pcl-side '+statusB+'" data-key="'+key+'" data-winner="'+b+'" aria-pressed="'+(lock.winner===b)+'">'+img(b)+'<span>'+safe(name(b))+'</span></button>'+
       '<button type="button" class="pcl-auto '+(!lock.winner?'pcl-choice-on':'')+'" data-auto="'+key+'" aria-label="Automatically simulate '+safe(name(a))+' versus '+safe(name(b))+'">AUTO</button></div>'+
       (inspect?'<a class="pcl-match-inspect" href="'+href+'">'+(firstWeek>END?safe(name(a))+' '+fmt(weeklyScoringMean(a,firstWeek))+' vs '+safe(name(b))+' '+fmt(weeklyScoringMean(b,firstWeek))+' · ':'')+'VIEW STARTER PROJECTIONS <span aria-hidden="true">↗</span></a>':'')+'</div>';
   }).join('');
   holder.innerHTML='<div class="pcl-schedule-source">'+(firstWeek>END?'TAP A WINNER TO TEST A SCENARIO':sources[selectedWeek]==='manual'?'MANUAL SCHEDULE':'SLEEPER SCHEDULE')+(lineupActive&&selectedWeek===firstWeek?' · CURRENT STARTERS FACTORED INTO ODDS':'')+'</div>'+rows;
 }
 function scheduleEditor(){
   var options='<option value="">Choose team</option>'+standings.slice().sort(function(a,b){return a.id-b.id;}).map(function(t){return '<option value="'+t.id+'">'+safe(t.name)+'</option>';}).join('');
   var rows=Array.from({length:5},function(_,i){return '<div class="pcl-edit-pair"><span>GAME '+(i+1)+'</span><select data-editor-row="'+i+'" data-editor-side="0">'+options+'</select><b>vs</b><select data-editor-row="'+i+'" data-editor-side="1">'+options+'</select></div>';}).join('');
   return '<div class="pcl-schedule-editor"><h3>ENTER WEEK '+selectedWeek+' MATCHUPS</h3><p>Choose each team exactly once. This schedule will be saved on your device until Sleeper publishes its own matchups.</p>'+rows+'<button type="button" data-save-schedule="1" class="pcl-primary">USE THESE MATCHUPS</button><p class="pcl-editor-error" id="pclEditError"></p></div>';
 }

 function renderMatchupRoute(){
   // The page refreshes every 30 seconds during live games. Preserve each
   // manager's expanded calculation details across these refreshes.
   var expandedMath={};
   root.querySelectorAll('.pcl-model-method[data-math-id]').forEach(function(panel){
     expandedMath[panel.dataset.mathId]=panel.open;
   });
   var game=(firstWeek>END?roundGames:allGames()).find(function(g){return g.week===firstWeek&&g.key===selectedMatchupKey;});
   var back='<a class="pcl-route-back" href="#/playoff-calculator">← PLAYOFF CALCULATOR</a>';
   if(!game||!modelWeekIsReady()){
     root.innerHTML=back+'<div class="pcl-warning">Week '+firstWeek+' projections are not yet available.</div>';
     return;
   }
   var choice=picked[game.key]||{};
   var pregame=showPregameComparisons();
   var modelReady=!!(lineupSnapshot&&lineupAdjustments&&currentWeekLineups);
   var points= modelReady?lineupSnapshot.players:{};
   var props=modelReady?lineupSnapshot.figProps||{}:{};
   var roster=(DATA.currentRoster||[]).filter(function(p){return +p.season===year&&String(p.league_id)===leagueId;});
   var named={};
   var historicalNames=(lineupSnapshot&&lineupSnapshot.player_names)||{};
   Object.keys(historicalNames).forEach(function(pid){
     var person=historicalNames[pid]||{};
     named[pid]={player_name:person.name||person.player_name,position:person.position||''};
   });
   roster.forEach(function(p){
      if(!p.player_id)return;
      var pid=String(p.player_id),prior=named[pid]||{};
      named[pid]=Object.assign({},p,{
        player_name:p.player_name||p.full_name||prior.player_name,
        position:p.position||prior.position
      });
    });
    Object.keys(lineupPlayerMetadata).forEach(function(pid){
      named[pid]=Object.assign({},named[pid]||{},lineupPlayerMetadata[pid]);
    });
   var positions=['QB','RB','RB','WR','WR','WR','TE','FLEX','FLEX','SUPER_FLEX'];
   var league= (DATA.leagueSettings||[]).find(function(r){return +r.season===year;});
   if(league){try{var config=JSON.parse(league.roster_positions_json||'[]').filter(function(p){return p!=='BN';});
     if(config.length===10)positions=config;
   }catch(e){}}
   function signed(v){return (v>=0?'+':'')+fmt(v);}
   function teamCard(id){
     var row=modelReady?currentWeekLineups.find(function(p){return +p.roster_id===id;}):null;
     var starters=row&&Array.isArray(row.starters)?row.starters.map(function(id){return id===null||id===undefined?'':String(id);}):[];
     var adjustment=modelReady?lineupAdjustments[id]:null;
     if(adjustment&&Array.isArray(adjustment.starters))starters=adjustment.starters;
     var valid=adjustment&&adjustment.available===true&&starters.length===10;
     var baseline=strength[id].mean;
     var delta=valid?strength[id].lineupDelta:null;
     var forecast=valid?strength[id].weekMean:baseline;
     var sum=valid?adjustment.starterTotal:null;
     var preweek=valid?adjustment.pregameStarterTotal:null;
     var teamRoster=roster.filter(function(p){return +p.franchise_id===id;}).map(function(p){
        return Object.assign({},p,named[String(p.player_id)]||{});
      });
      var rosterIds=new Set(teamRoster.map(function(p){return String(p.player_id);}));
      starters.forEach(function(pid){
        pid=String(pid||'');
        if(!pid||['0','null','undefined'].includes(pid)||rosterIds.has(pid)||!named[pid])return;
        rosterIds.add(pid);
        teamRoster.push(Object.assign({player_id:pid},named[pid]));
      });
     var best=modelReady&&window.figPlayoffLineupModel.bestLineup?
       window.figPlayoffLineupModel.bestLineup({roster:teamRoster,positions:positions,playerScores:points}):null;
     var gap=best&&preweek!==null?best.total-preweek:null;
     var bestDetails=best?'<details class="pcl-model-method" data-math-id="best-'+id+'"'+
       (expandedMath['best-'+id]?' open':'')+'><summary>VIEW BEST LINEUP</summary>'+
       '<div class="pcl-model-method-stats">'+best.starters.map(function(pid,i){
         var player=named[pid]||{},score=points[pid];
         var rate=score&&Number(score.games)>0&&score.projection!=null&&
           Number.isFinite(Number(score.projection))?Number(score.projection):0;
         return '<span><small>'+safe(positions[i])+' · '+safe(pid?(player.player_name||('Player '+pid)):'EMPTY SLOT')+
           '</small><b>'+fmt(rate)+'</b></span>';
       }).join('')+'</div><p>Full roster, including injured, bye, reserve and taxi players. Based on completed-game PPG only.</p></details>':'';
     // Build player rows as DOM nodes, not interpolated HTML. Each row stays
     // a single, balanced card even when live player data changes.
     function child(tag,parent,className,textValue){
       var el=document.createElement(tag);
       if(className)el.className=className;
       if(textValue!==undefined&&textValue!==null)el.textContent=String(textValue);
       parent.appendChild(el);
       return el;
     }
     var rows=starters.map(function(pid,i){
       var empty=!pid||['0','null','undefined'].includes(String(pid).trim().toLowerCase());
       var player=empty?{}:(named[pid]||{}),score=empty?{}:(points[pid]||{});
       var actual=!empty&&liveActuals&&liveActuals[pid];
       var actualNow=!!(actual&&actual.points!==null&&Number.isFinite(Number(actual.points)));
       var played=Number(score.games)>0;
       var historical=played&&score.projection!==null&&score.projection!==undefined?Number(score.projection):0;
       if(!Number.isFinite(historical))historical=0;
       var expected=actualNow&&actual.expected!==null&&actual.expected!==undefined?Number(actual.expected):NaN;
       var isProp=Number.isFinite(props[pid]);
       var rate=empty?0:actualNow&&Number.isFinite(expected)?expected:isProp?props[pid]:historical;
       var share=sum>0?100*rate/sum:0;
       var playerName=empty?'EMPTY SLOT':(player.player_name||player.full_name||('Player '+pid));
       var slot=positions[i]||'STARTER';
       var detail=empty?'UNFILLED STARTER · 0 POINTS':actualNow?
         String(actual.phase)+' · '+fmt(actual.points)+' SCORED'+
           (actual.phase==='LIVE'&&actual.progress!==null?
             ' · '+Math.round(100*actual.progress)+'% GAME ELAPSED':''):
         isProp?(firstWeek===17&&String(pid)==='6786'?'SLEEPER · FIG SCORING':'FIRST DOWN STUDIO · FIG SCORING'):
         played?score.games+' '+year+' GAME'+(Number(score.games)===1?'':'S'):
         'NO '+year+' SCORING HISTORY · 0 POINTS';
       var rowNode=document.createElement('div');
       rowNode.className='pcl-model-player'+(empty?' pcl-model-player-empty':'');
       var identity=child('div',rowNode,'pcl-model-player-name');
       child('small',identity,'',slot+(player.position&&player.position!==slot?' · '+player.position:''));
       child('strong',identity,'',playerName);
       child('span',identity,'',detail);
       var averages=child('div',rowNode,'pcl-model-player-averages');
       [[Math.min(8,Number(score.games)||0),score.last8_avg],
        [Math.min(3,Number(score.games)||0),score.last3_avg]].forEach(function(pair){
         var item=child('span',averages,'','LAST '+pair[0]+'  ');
         child('b',item,'',played?fmt(pair[1]):'–');
       });
       var result=child('div',rowNode,'pcl-model-player-points'+(actualNow?' pcl-player-live':''));
       child('b',result,'',rate.toFixed(2));
       child('small',result,'',actualNow?
         (actual.phase==='FINAL'?'FINAL POINTS':'LIVE EST. FINAL'):
         empty?'EMPTY SLOT':isProp?'FIG PROJECTION':played?'PROJECTED':'NO HISTORY');
       var bar=child('span',result,'pcl-model-player-bar');
       child('i',bar).style.width=clamp(share,0,100).toFixed(2)+'%';
       child('span',result,'pcl-model-player-share',share.toFixed(1)+'% OF LINEUP');
       return rowNode;
     });
     var status=valid?'<span class="pcl-model-chip">STARTERS APPLIED</span>':'<span class="pcl-model-chip pcl-model-chip-off">TEAM MODEL ONLY</span>';
     var actuals=valid?(adjustment.liveActualCount||0):0;
     var progress=valid&&Number.isFinite(strength[id].weekProgress)?
       Math.round(strength[id].weekProgress*100):0;
     var hasProps=starters.some(function(pid){return Number.isFinite(props[pid]);});
     var remaining=valid&&lineupSource==='LIVE'&&hasProps?
       '<span class="pcl-model-score-card"><small>PROJECTED POINTS LEFT</small><b>'+
       fmt(sum-adjustment.liveActualSum)+'</b><em>Includes unfinished games</em></span>':'';
     var label='<div class="pcl-model-team-head">'+img(id)+
       '<div><strong>'+safe(name(id))+'</strong>'+status+'</div></div>';
     var stats='<div class="pcl-model-summary pcl-model-summary-compact'+(pregame?' pcl-model-pregame':' pcl-model-live-only')+'">'+
       '<span class="pcl-model-score-card pcl-model-score-primary"><small>EXPECTED STARTER TOTAL</small>'+
       '<b>'+(valid?fmt(sum):'–')+'</b><em>Used for Week '+firstWeek+' win odds'+(actuals?' · '+actuals+' games started':'')+'</em></span>'+
       (pregame?
         '<span class="pcl-model-score-card"><small>SIMULATED WEEK '+firstWeek+' PPG</small>'+
         '<b>'+fmt(forecast)+'</b><em>Historical team-adjusted estimate</em></span>':'')+
       '<span class="pcl-model-score-card"><small>PRE-WEEK PROJECTION</small>'+
       '<b>'+(preweek!==null?fmt(preweek):'–')+'</b><em>Current starters, before live scoring</em></span>'+
       '<span class="pcl-model-score-card"><small>BEST LINEUP</small>'+
       '<b>'+(best?fmt(best.total):'–')+'</b><em>'+(gap!==null?signed(gap)+' vs pre-week · ':'')+
       'Full roster potential'+(best&&best.filled<positions.length?' · '+best.filled+'/'+positions.length+' slots':'')+'</em></span>'+
       remaining+bestDetails+
       (pregame?
         '<details class="pcl-model-method" data-math-id="'+id+'"'+(expandedMath[id]?' open':'')+'>'+
         '<summary>HOW IT IS CALCULATED</summary>'+
         '<div class="pcl-model-method-stats">'+
         '<span><small>TEAM BASELINE</small><b>'+fmt(baseline)+'</b></span>'+
         '<span><small>PREVIOUS STARTERS BASELINE</small><b>'+(valid?fmt(adjustment.typicalTotal):'–')+'</b></span>'+
         '<span><small>LINEUP ADJUSTMENT</small><b>'+(valid?signed(delta):'NOT APPLIED')+'</b></span></div>'+
         '</details>':'')+
       '</div>';
     var unavailable=starters.length!==10?'<div class="pcl-warning">Ten valid starters could not be verified. The standard team projection is being used.</div>':
       !valid?'<div class="pcl-warning">Insufficient completed prior lineups for the team baseline. No lineup adjustment was applied.</div>':'';
     var card=document.createElement('section');
     card.className='pcl-model-team';
     card.innerHTML=label+stats+
       '<div class="pcl-model-player-heading"><span>STARTING LINEUP</span><span>'+(hasProps?'FIRST DOWN STUDIO · FIG':'70% LAST 8 · 30% LAST 3')+'</span></div>'+
       '<div class="pcl-model-players"></div>'+unavailable+
       (hasProps?'<p class="pcl-legend">'+(firstWeek===17?'Dec 31 afternoon · Sleeper estimates for CeeDee Lamb and QB completions. ':'Dec 27 snapshot · ' )+'First Down Studio props with FIG scoring and estimated first downs and bonuses. Other starters use historical PPG. Live estimates include points already scored.</p>':'');
     var lineupContainer=card.querySelector('.pcl-model-players');
     if(rows.length)rows.forEach(function(rowNode){lineupContainer.appendChild(rowNode);});
     else lineupContainer.innerHTML='<div class="pcl-warning">No current starters available.</div>';
     return card;
   }
   var chance=modelMatchWinChance(game.a,game.b,firstWeek);
   root.innerHTML=back+'<section class="pcl-model-hero">'+
     '<div class="pcl-kicker">'+year+' · WEEK '+firstWeek+' · STARTER CONTRIBUTIONS</div>'+
     '<div class="pcl-model-versus"><span>'+img(game.a)+safe(name(game.a))+'</span><b>VS</b><span>'+img(game.b)+safe(name(game.b))+'</span></div>'+
     '<div class="pcl-model-headline"><span>'+safe(name(game.a))+' WIN PROBABILITY</span><strong>'+pc(chance)+'</strong>'+
     '<span>'+safe(name(game.b))+' WIN PROBABILITY</span><strong>'+pc(1-chance)+'</strong></div>'+
     '<div class="pcl-model-status">LINEUP SOURCE: '+safe(modelLineupLabel())+
     ' · '+(modelReady?(modelWeekIsEarly()?'PRELIMINARY · SUBJECT TO LINEUP CHANGES':'CURRENT STARTERS CHECKED'):'TEAM PROJECTIONS ONLY')+
     ' · '+Object.keys(liveActuals||{}).length+' NFL GAMES STARTED/FINAL'+
     ' <button type="button" data-refresh="1">RECHECK SLEEPER</button></div>'+
     '</section>'+
     '<div class="pcl-model-teams"></div>';
   root.querySelector('.pcl-model-teams').appendChild(teamCard(game.a));
   root.querySelector('.pcl-model-teams').appendChild(teamCard(game.b));
 }
 function reRender(){
   if(!document.getElementById('figPlayoffCalc'))return;
   if(routeMode==='team'){renderTeamRoute();return;}
   if(routeMode==='bracket'){renderPlayoffSim();return;}
   if(routeMode==='matchup'){renderMatchupRoute();return;}
   if(firstWeek>END){renderPostseason();return;}
   renderOdds();
   renderBracket(oddsResults);
   renderWeeks();
   root.querySelector('#pclMissing').textContent=missingWeeks().length?'Missing schedules: '+missingWeeks().map(function(w){return 'W'+w;}).join(', '):'All remaining weeks scheduled';
 }
 function handleClick(event){
   var sb=event.target.closest('button[data-bracket-run],button[data-bracket-reset],button[data-bracket-round]');
   if(sb&&root.contains(sb)){
     if(sb.dataset.bracketRun!==undefined){runBracketOnce();return;}
     if(sb.dataset.bracketReset!==undefined){bracketPicks={};bracketScores={};bracketSeason=null;saveBracket();renderPlayoffSim();return;}
     var key=sb.dataset.bracketRound,id=+sb.dataset.bracketWinner;
     if(['playin','semi1','semi2','final'].indexOf(key)<0||!teamById[id])return;
     if(bracketPicks[key]===id)delete bracketPicks[key];else bracketPicks[key]=id;
     delete bracketScores[key];
     if(key==='playin'){delete bracketPicks.semi1;delete bracketScores.semi1;}
     if(key==='playin'||key==='semi1'||key==='semi2'){delete bracketPicks.final;delete bracketScores.final;}
     saveBracket();renderPlayoffSim();return;
   }

   var row=event.target.closest('[data-team-row]');
   if(row&&root.contains(row)){location.hash='#/playoff-calculator/team/'+row.dataset.teamRow;return;}
   var b=event.target.closest('button');if(!b||!root.contains(b))return;
   if(b.dataset.path){
     allGames().filter(function(g){return g.a===selectedTeam||g.b===selectedTeam;}).forEach(function(g){
       if(b.dataset.path==='reset')delete picked[g.key];
       else picked[g.key]={winner:b.dataset.path==='win'?selectedTeam:g.a===selectedTeam?g.b:g.a};
     });
     scoreDrafts={};save();reRender();return;
   }
   if(b.dataset.team){selectedTeam=+b.dataset.team;reRender();return;}
   if(b.dataset.week){selectedWeek=+b.dataset.week;renderWeeks();return;}
   if(b.dataset.reset!==undefined){picked={};scoreDrafts={};save();reRender();return;}
   if(b.dataset.refresh!==undefined){b.disabled=true;b.textContent='REFRESHING…';loadSchedule().then(function(){reRender();}).finally(function(){b.disabled=false;b.textContent='RECHECK SLEEPER';});return;}
   if(b.dataset.auto){delete picked[b.dataset.auto];delete scoreDrafts[b.dataset.auto];save();reRender();return;}
   if(b.dataset.winner){
     var key=b.dataset.key,winner=+b.dataset.winner;
     if(picked[key]&&picked[key].winner===winner){delete picked[key];}else picked[key]={winner:winner};
     delete scoreDrafts[key];save();reRender();return;
   }
   if(b.dataset.saveSchedule){
     var selects=Array.from(root.querySelectorAll('[data-editor-row]')),pairs=Array.from({length:5},function(){return [null,null];});
     selects.forEach(function(x){pairs[+x.dataset.editorRow][+x.dataset.editorSide]=+x.value;});
     if(!validPairs(pairs)){
       root.querySelector('#pclEditError').textContent='Choose exactly five valid matchups, with each of the 10 teams appearing once.';
       return;
     }
     customSchedule[selectedWeek]=pairs;weeks[selectedWeek]=pairs;sources[selectedWeek]='manual';save();reRender();return;
   }
 }
 function handleChange(event){
   var t=event.target;if(!t)return;
   if(t.id==='pclTeamSelect'){selectedTeam=+t.value;reRender();return;}
 }
 function renderShell(){
   root.innerHTML='<section class="pcl-overview"><div class="pcl-kicker">'+year+' · FIVE-TEAM PLAYOFF FORMAT · WEEKS 1–14</div>'+
     '<div class="pcl-headline"><div><h2>THE PLAYOFF LAB</h2></div>'+
     '<div class="pcl-status"><span class="pcl-status-label">OFFICIAL RESULTS THROUGH</span><strong>WEEK '+(firstWeek-1)+'</strong><span id="pclMissing"></span></div></div>'+
     '</section>'+
     '<section class="section pcl-section"><div class="pcl-section-head"><h2>PLAYOFF ODDS</h2><span>TOP 5 QUALIFY · TOP 3 BYES</span></div><div id="pclOdds"></div></section>'+
     '<section id="pclWeekArea" class="section pcl-section pcl-whatif"><div class="pcl-section-head"><h2>WHAT-IF CALCULATOR</h2><span>TAP A WINNER · NO SCORES NEEDED</span></div>'+
     '<div class="pcl-actions"><button type="button" data-reset="1">RESET SCENARIO</button><button type="button" data-refresh="1">RECHECK SLEEPER</button></div>'+
     '<div class="pcl-week-tabs" id="pclWeeks"></div><div class="pcl-match-list" id="pclGames"></div></section>'+
     '<section class="section pcl-section"><div class="pcl-section-head"><h2>PROJECTED PLAYOFF BRACKET</h2><span>BASED ON PROJECTED SEEDS</span></div><div id="pclBracket"></div></section>'+
     '<div class="pcl-disclaimer">Odds are projections, not clinches. Only finalized scores count.</div>';
   root.addEventListener('click',handleClick);
   root.addEventListener('keydown',function(e){
     var row=e.target.closest('[data-team-row]');
     if(row&&(e.key==='Enter'||e.key===' ')){e.preventDefault();location.hash='#/playoff-calculator/team/'+row.dataset.teamRow;}
   });
   root.addEventListener('change',handleChange);
 }
 async function launch(routeType,routeValue){
   await load(['currentStandings','weeklyRanks','leagueSettings']);
   navActive('');
   getStandings();completed={};roundGames=[];
   if(firstWeek>END){await load(['allGames']);preparePlayoffs();nextArchiveCheck=Date.now()+300000;}
   computeStrength();
   picked=read('picks');
   // Old manually entered scores should not silently override the new winner-only UI.
   Object.keys(picked).forEach(function(key){
     var p=picked[key];if(!p||typeof p!=='object'){delete picked[key];return;}
     if(p.aPts!==undefined||p.bPts!==undefined){if(p.winner)picked[key]={winner:p.winner};else delete picked[key];}
   });
   customSchedule=read('schedule');scoreDrafts={};
   var storedBracket=read('bracket');bracketPicks=storedBracket.picks||{};bracketScores=storedBracket.scores||{};bracketSeason=storedBracket.season||null;
   routeMode=routeType==='team'?'team':routeType==='bracket'?'bracket':routeType==='matchup'?'matchup':'main';
   selectedTeam=routeMode==='team'&&teamById[+routeValue]?+routeValue:1;
   selectedMatchupKey=routeMode==='matchup'?String(routeValue||''):null;
   lastOddsKey=null;cachedOdds=null;
   if(routeType==='week'&&Number.isInteger(+routeValue)&&+routeValue>=firstWeek&&+routeValue<=END)selectedWeek=+routeValue;
   app.innerHTML=hero('LEAGUE PLAYOFF PICTURE','PLAYOFF CALCULATOR',firstWeek>END?'Follow the championship bracket and inspect current starter projections.':'Five teams make it. Play out the remaining schedule, or let the odds model do the work.')+'<div id="figPlayoffCalc" class="pcl"></div>';
   root=document.getElementById('figPlayoffCalc');
   if(routeMode==='main'&&firstWeek<=END){
     renderShell();root.querySelector('#pclOdds').innerHTML='<div class="pcl-loading">Checking upcoming matchups with Sleeper…</div>';
   }else{
     root.innerHTML='<div class="pcl-loading">Loading playoff projections…</div>';
     root.addEventListener('click',handleClick);
   }
   await loadSchedule();
   if(!root.isConnected||!location.hash.startsWith('#/playoff-calculator'))return;
  // With no remaining regular-season games, the model produces exact 0/100% seed odds.
   reRender();
   if(routeType==='week'){
     var weekArea=document.getElementById('pclWeekArea');if(weekArea)weekArea.scrollIntoView({block:'start'});
   }
 }
 window.figPlayoffCalculator=launch;
})();
