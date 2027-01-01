// The private query deliberately omits repository names, URLs, descriptions,
// file contents, branches, commit messages and authors. Return only aggregates.
export async function privateStats(query,owner){
  let cursor=null,count=0
  const bytes=new Map()
  do{
    const {viewer}=await query(`query($cursor:String){
      viewer{login repositories(first:40,after:$cursor,privacy:PRIVATE,ownerAffiliations:[OWNER]){
        pageInfo{hasNextPage endCursor}
        nodes{id isFork languages(first:100){edges{size node{name}} pageInfo{hasNextPage endCursor}}}
      }}
    }`,{cursor})
    if(viewer.login.toLowerCase()!==owner.toLowerCase())throw Error('Wrong token owner')
    const page=viewer.repositories
    for(const repo of page.nodes){
      count++
      if(repo.isFork)continue
      let languages=repo.languages
      for(;;){
        for(const {size,node} of languages.edges){
          if(size>0)bytes.set(node.name,(bytes.get(node.name)||0)+size)
        }
        if(!languages.pageInfo.hasNextPage)break
        const more=await query(`query($id:ID!,$cursor:String!){
          node(id:$id){... on Repository{languages(first:100,after:$cursor){
            edges{size node{name}} pageInfo{hasNextPage endCursor}
          }}}
        }`,{id:repo.id,cursor:languages.pageInfo.endCursor})
        languages=more.node.languages
      }
    }
    cursor=page.pageInfo.hasNextPage?page.pageInfo.endCursor:null
  }while(cursor)
  return {count,bytes}
}
