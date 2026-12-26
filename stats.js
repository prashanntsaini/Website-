const y="gyaan_stats_v1",c=(a=new Date)=>a.getFullYear()+"-"+String(a.getMonth()+1).padStart(2,"0")+"-"+String(a.getDate()).padStart(2,"0"),h=a=>String(a??"").replace(/[&<>"]/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[t]),o=()=>{try{return JSON.parse(localStorage.getItem(y))||{}}catch{return{}}},g=a=>{try{localStorage.setItem(y,JSON.stringify(a))}catch{}};export const XP_CORRECT=5,XP_WRONG=1,GOAL_OPTIONS=[10,20,30,50,100];export function logAnswer(a,t=0){const e=a===!0?1:a===!1?0:+a||0,s=a===!1?1:a===!0?0:+t||0;if(!e&&!s)return;const n=o(),r=c();n.days=n.days||{};const d=n.days[r]||(n.days[r]={a:0,c:0});d.a+=e+s,d.c+=e,n.xp=(n.xp||0)+e*5+s*1;const i=Object.keys(n.days).sort();for(;i.length>60;)delete n.days[i.shift()];g(n)}export const addXp=a=>{const t=o();t.xp=(t.xp||0)+a,g(t)},getGoal=()=>{const a=+o().goal;return a>0?a:20},setGoal=a=>{const t=o();t.goal=a,g(t)};export function today(){const a=(o().days||{})[c()]||{a:0,c:0};return{answered:a.a,correct:a.c,goal:getGoal()}}export function streak(){const a=o().days||{},t=new Date;a[c(t)]&&a[c(t)].a||t.setDate(t.getDate()-1);let e=0;for(;a[c(t)]&&a[c(t)].a;)e++,t.setDate(t.getDate()-1);return e}export function last7(){const a=o().days||{},t=[],e=new Date;e.setDate(e.getDate()-6);for(let s=0;s<7;s++){const n=a[c(e)]||{a:0,c:0};t.push({label:e.toLocaleDateString("en",{weekday:"short"}).slice(0,1),answered:n.a,correct:n.c,isToday:s===6}),e.setDate(e.getDate()+1)}return t}export function level(){const a=o().xp||0;let t=1;for(;a>=50*t*t;)t++;const e=50*(t-1)*(t-1),s=50*t*t;return{xp:a,level:t,into:a-e,need:s-e,pct:Math.round((a-e)/(s-e)*100)}}export const accuracy=()=>{const a=o().days||{};let t=0,e=0;return Object.values(a).forEach(s=>{t+=s.a,e+=s.c}),t?Math.round(e/t*100):null};export function todayCardHtml(){const a=today(),t=streak(),e=level(),s=last7(),n=accuracy(),r=Math.min(100,Math.round(a.answered/a.goal*100)),d=a.answered>=a.goal,i=34,p=2*Math.PI*i,u=Math.max(1,...s.map(l=>l.answered));return`<section class="gs-card" aria-label="Today">
    <div class="gs-top">
      <div class="gs-ring" role="img" aria-label="${r}% of daily goal">
        <svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="${i}" class="gs-bg"/><circle cx="40" cy="40" r="${i}" class="gs-fg ${d?"done":""}" stroke-dasharray="${(p*r/100).toFixed(1)} ${p.toFixed(1)}" transform="rotate(-90 40 40)"/></svg>
        <b>${d?"✓":r+"%"}</b>
      </div>
      <div class="gs-main">
        <h3>${d?"Daily goal complete!":"Today's goal"}</h3>
        <p>${a.answered} / ${a.goal} questions${a.answered?" · "+Math.round(a.correct/a.answered*100)+"% correct":""}</p>
        <a class="gs-goal" id="gs-goal" href="settings.html#study" style="text-decoration:none;display:inline-block">Change goal</a>
      </div>
    </div>
    <div class="gs-chips">
      <span class="gs-chip"><i>🔥</i><b>${t}</b><small>day streak</small></span>
      <span class="gs-chip"><i>⭐</i><b>${e.xp}</b><small>XP</small></span>
      <span class="gs-chip"><i>🎯</i><b>${n==null?"–":n+"%"}</b><small>accuracy</small></span>
    </div>
    <div class="gs-lv"><span>Level ${e.level}</span><div class="gs-bar"><i style="width:${e.pct}%"></i></div><small>${e.into}/${e.need} XP</small></div>
    <div class="gs-week" aria-label="Last 7 days">${s.map(l=>`<span class="${l.isToday?"now":""}" title="${l.answered} answered"><i style="height:${l.answered?Math.max(8,Math.round(l.answered/u*100)):4}%"></i><em>${h(l.label)}</em></span>`).join("")}</div>
  </section>`}export function mountTodayCard(a){const t=()=>{a.innerHTML=todayCardHtml()};return t(),t}
