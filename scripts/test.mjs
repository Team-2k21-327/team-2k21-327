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
 assert.match(after['assets/snake-2026.svg'],/2026 · 0 contributions · 0 commits/)
 assert.match(after['assets/snake-2027.svg'],/2027 · 6 contributions · 5 commits/)
 assert.equal(after['assets/snake-2027.svg'].match(/<title>2027-01-01/g).length,6)
 assert.match(after['assets/snake-2028.svg'],/2028-02-29/)
 assert.equal(after['assets/snake.svg'],after['assets/snake-2028.svg'])
 for(const year of [2027,2028])assert.equal(before['assets/snake-'+year+'.svg'],after['assets/snake-'+year+'.svg'])
 assert.match(after['README.md'],/### 2028[^]*### 2027[^]*### 2026/)
 assert.doesNotMatch(after['README.md'],/past year|undefined/)
})
