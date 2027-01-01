import {privateStats} from './private-stats.mjs'
import {collectYears} from './years.mjs'
import {render} from './render.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const owner=process.env.GITHUB_REPOSITORY_OWNER || 'team-2k21-327'
const repo=process.env.GITHUB_REPOSITORY?.split('/')[1]||owner
const token=process.env.GH_TOKEN
async function query(query,variables,credential=token){
  const res=await fetch('https://api.github.com/graphql',{
    method:'POST',headers:{Authorization:'Bearer '+credential,'Content-Type':'application/json'},
    body:JSON.stringify({query,variables}),signal:AbortSignal.timeout(45000)
  })
  if(!res.ok)throw Error('GitHub API status '+res.status)
  const {data,errors}=await res.json()
  if(errors?.length)throw Error('GitHub GraphQL request failed. Check permissions and rate limits.')
  return data
}
const project='name nameWithOwner url isPrivate isFork stargazerCount pushedAt primaryLanguage{name}'
async function collect(){
  if(!token)throw Error('Run through GitHub Actions or supply GH_TOKEN.')
  const {user}=await query(`query($login:String!){
    user(login:$login){
      login name bio location avatarUrl(size:160) followers{totalCount}
      pinnedItems(first:6,types:[REPOSITORY]){nodes{... on Repository{${project}}}}
      createdAt
    }
  }`,{login:owner})
  if(!user)throw Error('Expected a personal GitHub profile.')
  // Use the owner credential only for aggregate metrics. Project cards, pins,
  // and public profile details always use the repository-scoped token.
  const secret=process.env.PROFILE_STATS_TOKEN
  if(secret){
    try{
      const statsQuery=(q,v)=>query(q,v,secret)
      user.privateStats=await privateStats(statsQuery,owner)
      user.years=await collectYears(statsQuery,owner,user.createdAt)
      if(user.years.some(y=>y.restricted))throw Error('Incomplete contribution access')
      console.log('Aggregate metrics refreshed with owner access.')
    }catch{
      // Never print GraphQL responses, request variables or private identifiers.
      throw Error('Profile stats unavailable. Check PROFILE_STATS_TOKEN owner, expiration and repository access. Previous results retained.')
    }
  }else{
    console.log('PROFILE_STATS_TOKEN missing. Using public repository statistics.')
    user.years=await collectYears(query,owner,user.createdAt)
  }
  user.repos=[]
  let cursor=null
  do{
    const page=(await query(`query($login:String!,$cursor:String){
      user(login:$login){
        repositories(first:40,after:$cursor,privacy:PUBLIC,ownerAffiliations:[OWNER],orderBy:{field:NAME,direction:ASC}){
          pageInfo{hasNextPage endCursor}
          nodes{id ${project} languages(first:100){edges{size node{name}} pageInfo{hasNextPage endCursor}}}
        }
      }
    }`,{login:owner,cursor})).user.repositories
    for(const r of page.nodes){
      if(r.isPrivate)continue
      while(r.languages.pageInfo.hasNextPage){
        const more=(await query(`query($id:ID!,$cursor:String!){
          node(id:$id){... on Repository{languages(first:100,after:$cursor){
            edges{size node{name}} pageInfo{hasNextPage endCursor}
          }}}
        }`,{id:r.id,cursor:r.languages.pageInfo.endCursor})).node.languages
        r.languages.edges.push(...more.edges)
        r.languages.pageInfo=more.pageInfo
      }
      user.repos.push(r)
    }
    cursor=page.pageInfo.hasNextPage?page.pageInfo.endCursor:null
  }while(cursor)
  if(new URL(user.avatarUrl).hostname==='avatars.githubusercontent.com'){
    const img=await fetch(user.avatarUrl,{signal:AbortSignal.timeout(20000)})
    const type=img.headers.get('content-type')
    if(img.ok&&/^image\/(png|jpeg|webp|gif)$/.test(type)){
      const bytes=Buffer.from(await img.arrayBuffer())
      if(bytes.length<500000)user.photo='data:'+type+';base64,'+bytes.toString('base64')
    }
  }
  return user
}
const pending=process.argv.includes('--init')
const user=pending?null:await collect()
const files=render(user,owner,repo,readFileSync('scripts/template.md','utf8'))
for(const [name,data] of Object.entries(files))writeFileSync(name,data+'\n')
