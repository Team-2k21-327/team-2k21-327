import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {collectYears,calendarYears} from './years.mjs'
import {render} from './render.mjs'
const template=readFileSync('scripts/template.md','utf8')
function project(name,lang,size){
  return {name,nameWithOwner:'demo/'+name,url:'https://github.com/demo/'+name,primaryLanguage:{name:lang},stargazerCount:3,languages:{edges:[{size,node:{name:lang}}]}}
}
test('profile follows repositories, languages, pins, stars and activity',()=>{
 const a=project('first','C++',75),b=project('next','Go',25)
 const user={login:'demo',name:'A & B',bio:'<example>',followers:{totalCount:2},repos:[a],pinnedItems:{nodes:[]},contributionsCollection:{totalCommitContributions:2,contributionCalendar:{totalContributions:3,weeks:[{contributionDays:[{date:'2026-01-01',weekday:4,contributionCount:3}]}]}}}
 user.years=[{year:2026,...user.contributionsCollection}]
 const generate=()=>render(user,'demo','demo',template)
 const first=generate()
 assert.match(first['README.md'],/C\+\+ 100%/)
 assert.match(first['assets/header.svg'],/A &amp; B/)
 assert.match(first['assets/snake.svg'],/animateMotion/)
 user.repos.push(b,{...project('private','Ruby',500),isPrivate:true})
 user.pinnedItems.nodes.push(b)
 user.years[0].totalCommitContributions++
 user.contributionsCollection.contributionCalendar.totalContributions++
 user.contributionsCollection.contributionCalendar.weeks[0].contributionDays[0].contributionCount++
 user.followers.totalCount++
 const second=generate()
 const md=second['README.md']
 assert.match(md,/2 public repos · 6 stars · 4 contributions · 3 commits · 3 followers/)
 assert.match(md,/C\+\+ 75% · Go 25%/)
 assert.ok(md.indexOf('demo\/next')<md.indexOf('demo\/first'))
 assert.doesNotMatch(md,/Ruby|undefined|\{\{/)
 assert.match(second['assets/snake.svg'],/4 contributions/)
 assert.match(second['assets/stack.svg'],/25%/)
 assert.deepEqual(second,generate())
 user.repos.shift()
 assert.doesNotMatch(generate()['README.md'],/C\+\+|demo\/first/)
 user.repos[0].isFork=true
 assert.match(generate()['assets/stack.svg'],/No languages detected/)
})

test('a new year appears even without activity, including leap years',()=>{
 assert.deepEqual(calendarYears('2026-12-12',new Date('2027-12-31T18:59:59Z')),[2027,2026])
 assert.deepEqual(calendarYears('2026-12-12',new Date('2027-12-31T19:00:00Z')),[2028,2027,2026])
})
test('removing a year of activity leaves the next year intact',async()=>{
 let old=7
 const query=async(_,{from,to})=>{
   const year=Number(from.slice(0,4))
   assert.equal(from,year+'-01-01T00:00:00Z')
   assert.equal(to,year+'-12-31T23:59:59Z')
   const contributionDays=[{date:'2026-12-31',contributionCount:old},{date:'2027-01-01',contributionCount:6},{date:'2028-02-29',contributionCount:2}]
   return {user:{contributionsCollection:{totalCommitContributions:year===2026?old:year===2027?5:1,contributionCalendar:{weeks:[{contributionDays}]}}}}
 }
 const generate=async()=>{
   const years=await collectYears(query,'demo','2026-12-12',new Date('2028-03-01'))
   return render({login:'demo',years,repos:[],followers:{totalCount:0},pinnedItems:{nodes:[]}},'demo','demo',template)
 }
 const before=await generate()
 old=0
 const after=await generate()
 assert.match(after['assets/snake-2026.svg'],/0 contributions in 2026 · 0 commits/)
 assert.match(after['assets/snake-2027.svg'],/6 contributions in 2027 · 5 commits/)
 assert.equal(after['assets/snake-2027.svg'].match(/<title>2027-01-01/g).length,1)
 assert.match(after['assets/snake-2028.svg'],/2028-02-29/)
 assert.match(after['assets/snake.svg'],/year-2028[^]*year-2027[^]*year-2026/)
 for(const year of [2027,2028])assert.equal(before['assets/snake-'+year+'.svg'],after['assets/snake-'+year+'.svg'])
 assert.equal(after['README.md'].match(/assets\/snake/g).length,1)
 assert.match(after['README.md'],/assets\/snake\.svg/)
 assert.doesNotMatch(after['README.md'],/past year|undefined/)
})

test('one calendar, one bite for seven contributions on January 1 and a fresh counter in December',async()=>{
 const years=await collectYears(async(_,{from})=>{
   const date=from.startsWith('2027')?'2027-01-01':'2026-12-31'
   const n=date.startsWith('2027')?7:2
   return {user:{contributionsCollection:{totalCommitContributions:n-1,
     commitContributionsByRepository:[{contributions:{nodes:[{occurredAt:date+'T12:00:00Z',commitCount:n-1}],pageInfo:{hasNextPage:false}}}],
     contributionCalendar:{weeks:[{contributionDays:[{date,contributionCount:n}]}]}
   }}}
 },'demo','2026-12-12',new Date('2027-01-01'))
 const svg=render({login:'demo',followers:{totalCount:0},repos:[],pinnedItems:{nodes:[]},years},'demo','demo',template)['assets/snake.svg']
 assert.match(svg,/2027-01-01 · 7 contributions · 6 commits/)
 assert.match(svg,/2026-12-31 · 2 contributions · 1 commit/)
 assert.equal(svg.match(/<title>202[67]-/g).length,2)
 assert.deepEqual(svg.match(/Collected  [0-9]+ \/ 7/g),['Collected  0 / 7','Collected  7 / 7'])
 assert.match(svg,/Collected  7 \/ 7[^]*Collected  0 \/ 2/)
 assert.match(svg,/x="63" y="148" width="10" height="10" rx="2" fill="#39d353"/)
})

test('seven anonymized contributions included once across three active days',async()=>{
 const years=await collectYears(async()=>({user:{contributionsCollection:{
   totalCommitContributions:6,restrictedContributionsCount:7,
   contributionCalendar:{weeks:[{contributionDays:[
     {date:'2026-12-12',contributionCount:1},{date:'2026-12-15',contributionCount:3},{date:'2026-12-31',contributionCount:11}
   ]}]}}}}),'demo','2026-12-12',new Date('2026-12-31T11:00Z'))
 const svg=render({login:'demo',followers:{totalCount:0},repos:[],pinnedItems:{nodes:[]},years},'demo','demo',template)['assets/snake.svg']
 assert.match(svg,/15 contributions in 2026 · 6 public commits/)
 assert.deepEqual(svg.match(/Collected  [0-9]+ \/ 15/g),[0,1,4,15].map(n=>'Collected  '+n+' / 15'))
 assert.equal(svg.match(/<animateMotion /g).length,18)
})

import {privateStats} from './private-stats.mjs'
test('private metadata is reduced to counts and language bytes before rendering',async()=>{
 const privateProject={...project('hidden-fixture','Rust',75),id:'secret-id',isPrivate:true,code:'hidden-code'}
 privateProject.languages.pageInfo={hasNextPage:false}
 const mock=async(q,{cursor})=>{
   assert.doesNotMatch(q,/nameWithOwner|description|url|object\(|history\(/)
   return {viewer:{login:'demo',repositories:{nodes:[cursor?{...privateProject,isFork:true}:privateProject],
     pageInfo:{hasNextPage:!cursor,endCursor:'next'}}}}
 }
 const metrics=await privateStats(mock,'demo')
 assert.deepEqual(metrics,{count:2,bytes:new Map([['Rust',75]])})
 await assert.rejects(()=>privateStats(mock,'other'),/Wrong token owner/)
 const user={login:'demo',privateStats:metrics,repos:[project('open','Go',25)],pinnedItems:{nodes:[privateProject]},followers:{totalCount:0},years:[{year:2026,totalCommitContributions:12,contributionCalendar:{totalContributions:15,weeks:[{contributionDays:[{date:'2026-12-31',contributionCount:15,commits:12}]}]}}]}
 const files=render(user,'demo','demo',template)
 assert.match(files['README.md'],/3 repositories · 3 stars · 15 contributions · 12 commits/)
 assert.match(files['README.md'],/Rust 75% · Go 25%/)
 assert.match(files['assets/snake.svg'],/15 contributions in 2026 · 12 commits/)
 assert.doesNotMatch(Object.values(files).join(' '),/hidden-fixture|secret-id|hidden-code/)
})
