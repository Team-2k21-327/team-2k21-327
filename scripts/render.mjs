const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[x]))
const clean=s=>String(s||'').replace(/[\x00-\x1f\x7f]/g,' ').trim()
const short=(s,n)=>Array.from(s).length>n?Array.from(s).slice(0,n-1).join('')+'…':s
const num=n=>n.toLocaleString('en-US')
const count=(n,label,plural=label+'s')=>num(n)+' '+(n===1?label:plural)
const text=(x,y,t,size=13,w=600,color='#d1faf4',more='')=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="${w}" fill="${color}" ${more}>${esc(t)}</text>`
const rect=(x,y,w,h,r,fill,stroke='none')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`
const mint='#60e0ca',panel=(x,y,w,h)=>rect(x,y,w,h,15,'url(#panel)','#287f79')
function card(h,label,content){
return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="702" height="${h}" viewBox="0 0 702 ${h}" font-family="DejaVu Sans,Arial,sans-serif">
<title>${esc(label)}</title>
<defs>
<linearGradient id="base" x2="1" y2="1"><stop stop-color="#053d37"/><stop offset=".6" stop-color="#124e4c"/><stop offset="1" stop-color="#16334a"/></linearGradient>
<radialGradient id="green" cx=".19" cy=".08" r=".48" gradientTransform="translate(.095 0) scale(.5 1)"><stop stop-color="#1c988b"/><stop offset="1" stop-color="#0b554e" stop-opacity="0"/></radialGradient>
<radialGradient id="blue" cx=".72" cy="1" r=".48"><stop stop-color="#285e8c"/><stop offset="1" stop-color="#206781" stop-opacity="0"/></radialGradient>
<linearGradient id="panel" x2="1" y2=".4"><stop stop-color="#082321"/><stop offset=".72" stop-color="#0f3033"/><stop offset="1" stop-color="#10272e"/></linearGradient>
<clipPath id="portrait"><circle cx="78" cy="77" r="37"/></clipPath>
</defs>
${['base','green','blue'].map(id=>rect(.5,.5,701,h-1,16,'url(#'+id+')',id==='blue'?'#2b9485':'none')).join('')}
${content}
</svg>`
}
function stack(rows,pending){
 const h=Math.max(229,124+rows.length*27)
 let body=panel(22,21,658,h-43)+text(38,50,'Language Stack',21,800)+text(38,70,'Share of detected code by bytes',11,600,mint)+text(555,51,'> stack.scan',11,700,mint)
 if(!rows.length)body+=text(39,126,pending?'Waiting for the first GitHub Actions refresh':'No languages detected in original public repositories yet.',13)
 rows.forEach(([name,pct],i)=>{
   const y=94+27*i,color=['#45d1be','#c0f5ed',mint,'#6ebafa','#97d6fb'][i%5]
   body+=rect(40,y-7,8,8,4,color)+text(58,y,short(name,27),11,700)+text(270,y,pct,11,700,color,'text-anchor="end"')+rect(284,y-10,365,8,4,'#28484c')+rect(284,y-10,Math.max(1,3.65*parseFloat(pct.replace('<',''))).toFixed(2),8,4,color)
 })
 return card(h,'Language Stack',body)
}
function trail(calendar,label){
 const weeks=calendar?.weeks||[],cols=Math.max(53,weeks.length),pitch=604/cols
 const weeksWithDays=weeks.map(w=>new Map(w.contributionDays.map(d=>[d.weekday,d])))
 const food=[],points=[]
 let grid='',distance=0,total=0
 // Cross each week once, alternating direction so the snake never doubles back.
 function visit(i,j){
   const x=+(42+i*pitch).toFixed(3),y=+(88+j*pitch).toFixed(3)
   const prev=points.at(-1)
   if(prev)distance+=Math.hypot(x-prev.x,y-prev.y)
   points.push({x,y})
   const d=weeksWithDays[i]?.get(j)
   if(d?.contributionCount>0){
     total+=d.contributionCount
     food.push({x,y,d,distance,total})
   }
 }
 const max=Math.max(1,...weeks.flatMap(w=>w.contributionDays.map(d=>d.contributionCount)))
 visit(-1,3)
 let row=3,down=true
 for(let i=0;i<cols;i++){
   const active=[]
   for(let j=0;j<7;j++){
     const day=weeksWithDays[i]?.get(j)
     grid+=rect((37.5+i*pitch).toFixed(2),(83.5+j*pitch).toFixed(2),9,9,2,day?'#16373a':'#102d31')
     if(day?.contributionCount)active.push(j)
   }
   if(active.length){
     if(!down)active.reverse()
     for(const j of active)visit(i,j)
     row=active.at(-1)
     down=!down
   }else visit(i,row)
 }
 // Run along the lower edge after the last bite so the full tail stays visible.
 visit(cols,row);visit(cols,8);visit(-1,8)
 const seconds=Math.max(14,distance/123),speed=distance/seconds
 const time=n=>+(n/distance).toFixed(6)
 const loop=' dur="'+seconds.toFixed(3)+'s" repeatCount="indefinite"'
 const opacity=(values,times)=>'<animate attributeName="opacity" calcMode="discrete" values="'+values+'" keyTimes="'+times+'"'+loop+'/>'
 let body=panel(22,21,658,172)+text(37,47,'S N A K E   T R A I L',10,800,mint)+text(37,67,label,14,800)+grid
 if(!total)return card(215,label,body)
 body+='<defs><path id="route" d="M'+points.map(p=>p.x+' '+p.y).join(' L')+'"/></defs>'
 const end='text-anchor="end"'
 body+=text(655,47,'C O L L E C T E D',9,700,mint,end)
 function score(value,start,stop){
   const anim=start?opacity('0;1;0;0','0;'+start+';'+stop+';1'):opacity('1;0;0','0;'+stop+';1')
   return '<g opacity="'+(start?0:1)+'">'+text(655,67,num(value)+' / '+num(total),14,800,'#aff9e7',end)+anim+'</g>'
 }
 body+=score(0,0,time(food[0].distance))
 const growth=[]
 // One extra segment per contribution, scaled for very busy calendars.
 const capacity=Math.min(48,total)
 for(const [i,f] of food.entries()){
   const {x,y,d}=f,hit=time(f.distance),n=d.contributionCount
   const shade=Math.ceil(4*Math.sqrt(n/max))
   body+='<g><title>'+esc(d.date+' · '+count(n,'contribution'))+'</title>'+
     rect(x-4.5,y-4.5,9,9,2,['','#24957f','#34b79c','#51d9c2','#89fbe4'][shade])+
     opacity('1;0;0','0;'+hit+';1')+'</g>'
   body+=score(f.total,hit,food[i+1]?time(food[i+1].distance):.999999)
   while(growth.length<Math.round(capacity*f.total/total))growth.push(f.distance)
 }
 const segmentCount=3+growth.length
 for(let k=segmentCount-1;k>=0;k--){
   const lag=k*10
   const appear=Math.max(lag,k<3?0:growth[k-3])
   const shape=k?rect(-4.5,-4.5,9,9,2.5,'#39d5b5'):rect(-6,-6,12,12,4,'#b0fff0')+rect(-3,-3,2,2,1,'#113331')+rect(1,-3,2,2,1,'#113331')
   const show=appear?opacity('0;1;0;0','0;'+time(appear)+';0.992;1'):opacity('1;0;0','0;0.992;1')
   body+='<g opacity="0">'+show+'<g opacity="'+(1-.68*k/segmentCount).toFixed(2)+'">'+shape+
      '<animateMotion begin="'+(lag/speed).toFixed(4)+'s"'+loop+'><mpath xlink:href="#route"/></animateMotion></g></g>'
 }
 return card(215,label,body)
}
export function render(u,owner,repo,template){
 const login=u?.login||owner,name=clean(u?.name)||(!u&&login==='team-2k21-327'?'Team Work2k21':login)
 const bio=clean(u?.bio)||'Building with code on GitHub.',location=clean(u?.location)||'the public internet'
 const repos=(u?.repos||[]).filter(r=>!r.isPrivate)
 const cal=u?.contributionsCollection.contributionCalendar
 const totals=new Map()
 for(const r of repos)if(!r.isFork)for(const e of r.languages.edges){
   if(e.size>0)totals.set(e.node.name,(totals.get(e.node.name)||0)+e.size)
 }
 const bytes=[...totals.values()].reduce((a,b)=>a+b,0)
 const rows=[...totals].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([lang,n])=>{
   const pct=n/bytes*100
   return [lang,pct<.1?'<0.1%':Number(pct.toFixed(1))+'%']
 })
 const pending='Waiting for GitHub Actions'
 const stats=u?[count(repos.length,'public repo'),count(repos.reduce((n,r)=>n+r.stargazerCount,0),'star'),count(cal.totalContributions,'contribution'),count(u.contributionsCollection.totalCommitContributions,'commit'),count(u.followers.totalCount,'follower')]:[]
 const summary=stats.join(' · ')||pending
 const featured=new Map()
 for(const r of [...(u?.pinnedItems.nodes||[]),...repos.filter(r=>r.name.toLowerCase()!==repo.toLowerCase()).sort((a,b)=>String(b.pushedAt||'').localeCompare(a.pushedAt||''))]){
   if(r&&!r.isPrivate&&!featured.has(r.nameWithOwner))featured.set(r.nameWithOwner,r)
 }
 const links=[...featured.values()].slice(0,6).map(r=>`<p><a href="${esc(r.url)}"><strong>${esc(r.nameWithOwner)}</strong></a> · ${esc(r.primaryLanguage?.name||'Repository')} · ${count(r.stargazerCount,'star')}</p>`).join('\n')
 const label=u?stats[2]+' · past year':pending
 const fields={login,name,location,bio,upper:login.toUpperCase(),pages:login.toLowerCase()+'.github.io'+(repo.toLowerCase()===login.toLowerCase()+'.github.io'?'':'/'+repo),summary,highlights:summary,stack:rows.map(r=>r.join(' ')).join(' · ')||'Language Stack',snake:label+' · Play Snake'}
 const html={featured:links||(u?'No public projects to feature yet.':pending),stats:stats.length?[0,2,3,4].map(i=>stats[i].replace(/^([\d,]+)/,'<strong>$1</strong>')).join('<br>\n')+'<br><sub>Activity over the past year</sub>':pending}
 const readme=template.replace(/\{\{(\w+)\}\}/g,(_,k)=>html[k]??esc(fields[k])).trimEnd()
 let hero=panel(21,21,660,154)+rect(38,37,80,80,40,'#0a1720','#45bfb2')
 hero+=u?.photo?`<image x="41" y="40" width="74" height="74" clip-path="url(#portrait)" xlink:href="${u.photo}"/>`:text(78,87,login.slice(0,2).toUpperCase(),26,800,mint,'text-anchor="middle"')
 hero+=text(135,56,'@'+login,12,700,mint)+text(135,99,short(name,25),Math.min(36,Math.floor(715/Math.min(25,name.length))),800)+text(135,122,short(bio,69),11,500,mint)
 ;['Open Source','Projects','Systems'].forEach((t,i)=>{hero+=rect(37+i*104,135,93,23,12,'#163533','#2b9283')+text(84+i*104,151,t,10,700,'#d1faf4','text-anchor="middle"')})
 let highlights=text(24,36,'H I G H L I G H T S',10,800,mint)
 ;[stats[3]||'Commits',stats[0]||'Public repositories',stats[1]||'Stars'].forEach((t,i)=>{
   const x=22+i*223
   highlights+=panel(x,49,210,79)+rect(x,67,4,42,2,['#46d5be','#2cd4e6','#619deb'][i])+text(x+17,80,t,13,800)+text(x+17,103,u?['Over the past year','A body of work in motion','Across public repositories'][i]:'Awaiting first refresh',10,500,mint)
 })
 return {'README.md':readme,'assets/header.svg':card(196,name,hero),'assets/contact.svg':card(102,login,panel(21,18,660,66)+rect(161,32,380,38,19,'#071e21','#4fcdb7')+text(351,56,'GitHub   @'+login,12,700,'#d1faf4','text-anchor="middle"')),'assets/highlights.svg':card(147,summary,highlights),'assets/stack.svg':stack(rows,!u),'assets/snake.svg':trail(cal,label)}
}
