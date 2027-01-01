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
 // Keep the original date for each bite, even when several share a day.
 const food=[]
 for(const week of calendar?.weeks||[]){
   for(const day of week.contributionDays){
     for(let i=1;i<=day.contributionCount;i++)food.push({date:day.date,index:i})
   }
 }
 const total=food.length
 // Spread the squares along a winding route. Densify the grid for busy years.
 let cols=53,rows=7
 while(cols*rows<total+10){cols+=6;rows=2*Math.floor(cols/15)+1}
 const pitch=604/cols,side=pitch*.79,round=n=>+n.toFixed(4)
 const xy=(i,j)=>[round(37+(i+.5)*pitch),round(82+(j+.5)*pitch)]
 const tile=(x,y,fill)=>rect(round(x-side/2),round(y-side/2),round(side),round(side),round(side*.22),fill)
 let body=panel(22,21,658,172)+text(37,47,'S N A K E   T R A I L',10,800,mint)+text(37,67,label,14,800)
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)body+=tile(...xy(i,j),'#16373a')
 if(!total)return card(215,label,body)

 const route=[],slots=[]
 const lanes=total<=145?3:total<=245?5:rows
 for(let lane=0;lane<lanes;lane++){
   const row=Math.round(lane*(rows-1)/(lanes-1))
   const left=lane%2===0
   route.push(xy(left?0:cols-1,row),xy(left?cols-1:0,row))
   for(let i=0;i<cols;i++){
     if(lane===0&&i<4)continue
     slots.push({pos:xy(left?i:cols-1-i,row),step:lane*(cols-1)+row+i})
   }
 }
 // Continue after the final square to display the fully grown snake.
 route.push(xy(cols-1,rows+1),xy(cols-25,rows+1))
 const steps=lanes*(cols-1)+rows+1+24
 const seconds=Math.max(16,Math.min(120,total*1.2+3))
 const loop=' dur="'+seconds+'s" repeatCount="indefinite"'
 const opacity=(values,times)=>'<animate attributeName="opacity" calcMode="discrete" values="'+values+'" keyTimes="'+times+'"'+loop+'/>'
 const hits=food.map((item,i)=>{
   const slot=slots[Math.floor((i+.5)*slots.length/total)]
   return {...item,...slot,time:+(slot.step/steps).toFixed(8)}
 })
 body+='<defs><path id="route" d="M'+route.map(p=>p.join(' ')).join(' L')+'"/></defs>'
 const end='text-anchor="end"'
 body+=text(655,47,'C O L L E C T E D',9,700,mint,end)
 function score(value,start,stop){
   const anim=start?opacity('0;1;0;0','0;'+start+';'+stop+';1'):opacity('1;0;0','0;'+stop+';1')
   return '<g opacity="'+(start?0:1)+'">'+text(655,67,num(value)+' / '+num(total),14,800,'#aff9e7',end)+anim+'</g>'
 }
 body+=score(0,0,hits[0].time)
 for(const [i,hit] of hits.entries()){
   body+='<g><title>'+esc(hit.date+' · contribution '+hit.index)+'</title>'+
     tile(...hit.pos,'#68f5d9')+opacity('1;0;0','0;'+hit.time+';1')+'</g>'
   body+=score(i+1,hit.time,hits[i+1]?.time??.99999999)
 }
 // Each bite hides one square, updates the counter and reveals one tail segment
 // at exactly the same time. The tail follows the head along the same path.
 const segmentCount=3+total
 for(let k=segmentCount-1;k>=0;k--){
   const lag=k*.91/steps
   const appear=k<3?+lag.toFixed(8):hits[k-3].time
   const shape=k?rect(-4.5,-4.5,9,9,2.5,'#39d5b5'):rect(-6,-6,12,12,4,'#b0fff0')+rect(-3,-3,2,2,1,'#113331')+rect(1,-3,2,2,1,'#113331')
   const show=appear?opacity('0;1;0;0','0;'+appear+';0.99999;1'):opacity('1;0;0','0;0.99999;1')
   body+='<g opacity="0">'+show+'<g opacity="'+(1-.64*k/segmentCount).toFixed(2)+'"><g transform="scale('+round(pitch/11.4)+')">'+shape+'</g>'+
      '<animateMotion begin="'+(lag*seconds).toFixed(6)+'s"'+loop+'><mpath xlink:href="#route"/></animateMotion></g></g>'
 }
 return card(215,label,body)
}
export function render(u,owner,repo,template){
 const login=u?.login||owner,name=clean(u?.name)||(!u&&login==='team-2k21-327'?'Team Work2k21':login)
 const bio=clean(u?.bio)||'Building with code on GitHub.',location=clean(u?.location)||'the public internet'
 const repos=(u?.repos||[]).filter(r=>!r.isPrivate)
 const years=u?.years||[]
 const current=years[0]
 const cal=current?.contributionCalendar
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
 const stats=u?[count(repos.length,'public repo'),count(repos.reduce((n,r)=>n+r.stargazerCount,0),'star'),count(cal.totalContributions,'contribution'),count(current.totalCommitContributions,'commit'),count(u.followers.totalCount,'follower')]:[]
 const summary=current?current.year+' · '+stats.join(' · '):pending
 const featured=new Map()
 for(const r of [...(u?.pinnedItems.nodes||[]),...repos.filter(r=>r.name.toLowerCase()!==repo.toLowerCase()).sort((a,b)=>String(b.pushedAt||'').localeCompare(a.pushedAt||''))]){
   if(r&&!r.isPrivate&&!featured.has(r.nameWithOwner))featured.set(r.nameWithOwner,r)
 }
 const links=[...featured.values()].slice(0,6).map(r=>`<p><a href="${esc(r.url)}"><strong>${esc(r.nameWithOwner)}</strong></a> · ${esc(r.primaryLanguage?.name||'Repository')} · ${count(r.stargazerCount,'star')}</p>`).join('\n')
 const annualFiles={}
 const fields={login,name,location,bio,upper:login.toUpperCase(),pages:login.toLowerCase()+'.github.io'+(repo.toLowerCase()===login.toLowerCase()+'.github.io'?'':'/'+repo),summary,highlights:summary,stack:rows.map(r=>r.join(' ')).join(' · ')||'Language Stack'}
 const html={featured:links||(u?'No public projects to feature yet.':pending),stats:stats.length?[0,2,3,4].map(i=>stats[i].replace(/^([\d,]+)/,'<strong>$1</strong>')).join('<br>\n')+'<br><sub>Activity in '+current.year+'</sub>':pending}
 html.annualTrails=years.map(({year,contributionCalendar:calendar,totalCommitContributions:commits})=>{
   const label=year+' · '+count(calendar.totalContributions,'contribution')+' · '+count(commits,'commit')
   const path='assets/snake-'+year+'.svg'
   annualFiles[path]=trail(calendar,label)
   return '### '+year+'\n\n<p align="center"><a href="https://'+esc(fields.pages)+'/#snake"><img src="./'+path+'" width="702" alt="'+esc(label)+' · Play Snake" title="Play Snake"></a></p>'
 }).join('\n\n')||pending
 const readme=template.replace(/\{\{(\w+)\}\}/g,(_,k)=>html[k]??esc(fields[k])).trimEnd()
 let hero=panel(21,21,660,154)+rect(38,37,80,80,40,'#0a1720','#45bfb2')
 hero+=u?.photo?`<image x="41" y="40" width="74" height="74" clip-path="url(#portrait)" xlink:href="${u.photo}"/>`:text(78,87,login.slice(0,2).toUpperCase(),26,800,mint,'text-anchor="middle"')
 hero+=text(135,56,'@'+login,12,700,mint)+text(135,99,short(name,25),Math.min(36,Math.floor(715/Math.min(25,name.length))),800)+text(135,122,short(bio,69),11,500,mint)
 ;['Open Source','Projects','Systems'].forEach((t,i)=>{hero+=rect(37+i*104,135,93,23,12,'#163533','#2b9283')+text(84+i*104,151,t,10,700,'#d1faf4','text-anchor="middle"')})
 let highlights=text(24,36,'H I G H L I G H T S',10,800,mint)
 ;[stats[3]||'Commits',stats[0]||'Public repositories',stats[1]||'Stars'].forEach((t,i)=>{
   const x=22+i*223
   highlights+=panel(x,49,210,79)+rect(x,67,4,42,2,['#46d5be','#2cd4e6','#619deb'][i])+text(x+17,80,t,13,800)+text(x+17,103,u?['Commits in '+current.year,'A body of work in motion','Across public repositories'][i]:'Awaiting first refresh',10,500,mint)
 })
 return {'README.md':readme,'assets/header.svg':card(196,name,hero),'assets/contact.svg':card(102,login,panel(21,18,660,66)+rect(161,32,380,38,19,'#071e21','#4fcdb7')+text(351,56,'GitHub   @'+login,12,700,'#d1faf4','text-anchor="middle"')),'assets/highlights.svg':card(147,summary,highlights),'assets/stack.svg':stack(rows,!u),...annualFiles,'assets/snake.svg':current?annualFiles['assets/snake-'+current.year+'.svg']:trail(null,pending)}
}
