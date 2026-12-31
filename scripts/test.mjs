import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {render} from './render.mjs'
const template=readFileSync('scripts/template.md','utf8')
function project(name,lang,size){
  return {name,nameWithOwner:'demo/'+name,url:'https://github.com/demo/'+name,primaryLanguage:{name:lang},stargazerCount:3,languages:{edges:[{size,node:{name:lang}}]}}
}
test('profile follows repositories, languages, pins, stars and activity',()=>{
 const a=project('first','C++',75),b=project('next','Go',25)
 const user={login:'demo',name:'A & B',bio:'<example>',followers:{totalCount:2},repos:[a],pinnedItems:{nodes:[]},contributionsCollection:{totalCommitContributions:2,contributionCalendar:{totalContributions:3,weeks:[{contributionDays:[{date:'2026-01-01',weekday:4,contributionCount:3}]}]}}}
 const generate=()=>render(user,'demo','demo',template)
 const first=generate()
 assert.match(first['README.md'],/C\+\+ 100%/)
 assert.match(first['assets/header.svg'],/A &amp; B/)
 assert.match(first['assets/snake.svg'],/animateMotion/)
 user.repos.push(b,{...project('private','Ruby',500),isPrivate:true})
 user.pinnedItems.nodes.push(b)
 user.contributionsCollection.totalCommitContributions++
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
