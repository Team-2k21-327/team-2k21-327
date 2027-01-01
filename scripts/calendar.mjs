// A single clock controls the calendar, active year, counter and snake.
const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const fmt=n=>n.toLocaleString('en-US')
const amount=(n,name)=>fmt(n)+' '+name+(n===1?'':'s')
const rect=(x,y,w,h,c,r=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const text=(x,y,s,size=13,color='#c9d1d9',weight=500,anchor='start')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-weight="${weight}" text-anchor="${anchor}">${s}</text>`
const colors=['#161b22','#0e4429','#006d32','#26a641','#39d353']
const round=n=>+n.toFixed(8)
function plan({year,totalCommitContributions:commits,contributionCalendar:cal}){
 const total=cal.totalContributions
 const daily=new Map(cal.weeks.flatMap(w=>w.contributionDays).map(d=>[d.date,d]))
 const start=Date.UTC(year,0,1),offset=new Date(start).getUTCDay()
 const pitch=13,active=[]
 let grid='',lastMonth=-1
 for(let day=0;day<(Date.UTC(year+1,0,1)-start)/86400000;day++){
   const dt=new Date(start+day*86400000),date=dt.toISOString().slice(0,10)
   const x=68+Math.floor((day+offset)/7)*pitch,y=88+dt.getUTCDay()*pitch
   const month=dt.getUTCMonth()
   if(month!==lastMonth){grid+=text(x-5,70,months[month],12);lastMonth=month}
   grid+=rect(x-5,y-5,10,10,colors[0])
   const d=daily.get(date)
   if(d?.contributionCount)active.push({...d,x,y,month})
 }
 for(const [i,name] of ['Mon','Wed','Fri'].entries())grid+=text(17,105+i*26,name,12)
 const header=amount(total,'contribution')+' in '+year+' · '+amount(commits,'commit')
 if(!total)return {year,header,grid,total,active,duration:2.5}
 // Approach each day from above. Leave room for the tail before the first bite.
 const first=active[0],sign=first.x<400?1:-1
 let x=first.x+sign*312,y=first.y-11,t=0,dist=0
 let path='M'+x+' '+y
 const frames=[[0,0]],bites=[]
 const pace=Math.min(.55,30/total),travel=Math.max(160,active.length*6)
 function move(a,b){
   const length=Math.hypot(a-x,b-y)
   if(!length)return
   path+=' L'+a+' '+b
   x=a;y=b;dist+=length;t+=length/travel
   frames.push([t,dist])
 }
 function wait(seconds){t+=seconds;frames.push([t,dist])}
 for(const d of active){
   move(d.x,y);move(d.x,d.y-11)
   d.arrive=t
   d.bites=[]
   for(let i=1;i<=d.contributionCount;i++){
     t+=pace
     d.bites.push(t)
     bites.push({t,day:d,i,dist})
   }
   frames.push([t,dist])
 }
 const last=active.at(-1)
 move(last.x+(last.x<400?16:-16),y)
 move(x,182);move(x+(x<400?205:-205),182)
 wait(1.1)
 return {year,header,grid,total,active,frames,path,dist,bites,duration:t}
}

export function calendar(years){
 const plans=years.map(plan)
 const duration=plans.reduce((n,p)=>n+p.duration,0)
 const height=Math.max(238,48+plans.length*36)
 let svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="912" height="${height}" viewBox="0 0 912 ${height}" font-family="DejaVu Sans,Arial,sans-serif">
<title>Contributions by year · ${plans.map(p=>p.year).join(' → ')}</title>`
 svg+=rect(0,0,912,height,'#0d1117',12)+'<rect x="7" y="42" width="771" height="186" rx="7" fill="none" stroke="#343c46"/>'
 svg+=text(17,212,'One bite per contribution',12,'#9ba8b7')+text(606,212,'Less',11)
 colors.forEach((c,i)=>svg+=rect(639+i*13,202,10,10,c))
 svg+=text(709,212,'More',11)
 plans.forEach((p,i)=>svg+=text(847,32+i*36,p.year,14,'#9ba8b7',500,'middle'))
 const loop=` dur="${duration}s" repeatCount="indefinite"`
 function window(start,finish){
   const times=[0],values=[start===0?1:0]
   if(start>0){times.push(round(start/duration));values.push(1)}
   if(finish<duration-1e-7){times.push(round(finish/duration));values.push(0)}
   times.push(1);values.push(values.at(-1))
   return `<animate attributeName="opacity" calcMode="discrete" keyTimes="${times.join(';')}" values="${values.join(';')}"${loop}/>`
 }
 let base=0
 for(const [index,p] of plans.entries()){
   const stop=base+p.duration
   const visible=(a,b)=>window(base+a,base+b)
   svg+='<g id="year-'+p.year+'" opacity="'+(index?0:1)+'">'+window(base,stop)
   svg+=text(9,28,p.header,16,'#edf3fa',600)+rect(793,10+index*36,108,32,'#1f6feb',6)+text(847,31+index*36,p.year,14,'white',700,'middle')+p.grid
   if(!p.total){
     svg+=text(760,28,'No activity yet',13,'#9ba8b7',500,'end')+'</g>'
     base=stop;continue
   }
   svg+='<defs><path id="route'+p.year+'" d="'+p.path+'"/></defs>'
   for(const d of p.active){
     const n=d.contributionCount
     const desc=d.date+' · '+amount(n,'contribution')+(d.commits==null?'':' · '+amount(d.commits,'commit'))
     svg+='<g><title>'+desc+'</title>'+visible(0,d.bites.at(-1))
     svg+=rect(d.x-5,d.y-5,10,10,colors[Math.min(4,1+Math.ceil(Math.log2(n)))])
     svg+='</g>'
     // A shrinking mint strip shows how many bites remain on the same date.
     for(let j=0;j<n;j++){
       const start=j?d.bites[j-1]:d.arrive
       svg+='<g opacity="0">'+visible(start,d.bites[j])+rect(d.x-5,d.y+3,round(10*(n-j)/n),2,'#acffec',1)+'</g>'
     }
     const label=months[d.month]+' '+Number(d.date.slice(-2))+' · '+amount(n,'contribution')+(d.commits==null?'':' · '+amount(d.commits,'commit'))
     svg+='<g opacity="0">'+visible(d.arrive,d.bites.at(-1)+.001)+text(395,212,label,12,'#79ead2',600,'middle')+'</g>'
   }
   for(let i=0;i<=p.total;i++){
     const from=i?p.bites[i-1].t:0,to=p.bites[i]?.t??p.duration
     svg+='<g opacity="'+(i?0:1)+'">'+visible(from,to)+text(767,28,'Collected  '+fmt(i)+' / '+fmt(p.total),14,'#6fe4cd',700,'end')+'</g>'
   }
   // Body segments follow the head's distance rather than a time delay, so
   // the snake stays extended when it stops to eat several bites on a day.
   const times=p.frames.map(([time])=>round((base+time)/duration))
   if(base>0)times.unshift(0)
   if(stop<duration-1e-7)times.push(1)
   const spacing=Math.min(10,300/(p.total+3))
   const motion=(lag)=>{
     const pos=p.frames.map(([,dist])=>round(Math.max(0,dist-lag)/p.dist))
     if(base>0)pos.unshift(0)
     if(stop<duration-1e-7)pos.push(pos.at(-1))
     return `<animateMotion calcMode="linear" keyTimes="${times.join(';')}" keyPoints="${pos.join(';')}"${loop}><mpath xlink:href="#route${p.year}"/></animateMotion>`
   }
   // For very large years, draw one continuously lengthening stroke instead
   // of generating a full motion timeline for every tail segment.
   if(p.total>60){
     const samples=p.frames.map(([time,dist])=>({time,dist}))
     for(const b of p.bites)samples.push({time:b.t,dist:b.dist})
     const sorted=[...new Map(samples.map(s=>[s.time,s])).values()].sort((a,b)=>a.time-b.time)
     let eaten=0
     const bars=sorted.map(({time,dist})=>{
       while(eaten<p.bites.length&&p.bites[eaten].t<=time)eaten++
       const length=Math.min(dist,(eaten+2)*spacing)
       return '0 '+round(dist-length)+' '+round(length)+' '+Math.ceil(p.dist+1)
     })
     const keys=sorted.map(s=>round((base+s.time)/duration))
     if(base){keys.unshift(0);bars.unshift(bars[0])}
     if(stop<duration-1e-7){keys.push(1);bars.push(bars.at(-1))}
     svg+='<use xlink:href="#route'+p.year+'" fill="none" stroke="#39c6ad" stroke-width="7" stroke-dasharray="0 999999"><animate attributeName="stroke-dasharray" keyTimes="'+keys.join(';')+'" values="'+bars.join(';')+'"'+loop+'/></use>'
   }else{
     for(let k=p.total+2;k>0;k--){
       const show=k<3?0:p.bites[k-3].t
       svg+='<g opacity="0">'+visible(show,p.duration)+motion(k*spacing)+rect(-4.4,-4.4,8.8,8.8,k%2?'#36c5aa':'#51d5bd',2.5)+'</g>'
     }
   }
   const travelSpeed=Math.max(160,p.active.length*6)
   const nodTimes=[0],nods=[0]
   for(const d of p.active){
     let prev=d.arrive
     for(const t of d.bites){
       const delta=Math.min((t-prev)*.35,5/travelSpeed)
       nodTimes.push(round((base+t-delta)/duration),round((base+t)/duration),round((base+t+delta)/duration))
       nods.push(0,6,0)
       prev=t
     }
   }
   nodTimes.push(1);nods.push(0)
   const nod='<animateTransform attributeName="transform" type="translate" keyTimes="'+nodTimes.join(';')+'" values="'+nods.map(n=>'0 '+n).join(';')+'"'+loop+'/>'
   svg+='<g>'+motion(0)+'<g>'+nod+rect(-6,-5.5,12,11,'#adfff0',4)+rect(-3,-2,2,2,'#102b2f',1)+rect(1,-2,2,2,'#102b2f',1)+'</g></g></g>'
   base=stop
 }
 return svg+'</svg>'
}
