// Group by the dates on GitHub's calendar, not by a rolling 365-day window.
export function calendarYears(createdAt,now=new Date()){
 const first=Number(createdAt.slice(0,4))
 const current=Number(new Intl.DateTimeFormat('en-US',{year:'numeric',timeZone:'Asia/Karachi'}).format(now))
 return Array.from({length:current-first+1},(_,i)=>current-i)
}

export async function collectYears(query,login,createdAt,now=new Date()){
 const history=[]
 for(const year of calendarYears(createdAt,now)){
   const from=year+'-01-01T00:00:00Z',to=year+'-12-31T23:59:59Z'
   const {user}=await query(`query($login:String!,$from:DateTime!,$to:DateTime!){
     user(login:$login){
       contributionsCollection(from:$from,to:$to){
         restrictedContributionsCount
         totalCommitContributions
         commitContributionsByRepository(maxRepositories:100){contributions(first:100){nodes{occurredAt commitCount} pageInfo{hasNextPage}}}
         contributionCalendar{weeks{contributionDays{date contributionCount}}}
       }
     }
   }`,{login,from,to})
   const {totalCommitContributions,contributionCalendar}=user.contributionsCollection
   // Ignore padding at week boundaries so January never appears in December.
   const days=contributionCalendar.weeks.flatMap(w=>w.contributionDays)
     .filter(d=>d.date.startsWith(year+'-')&&d.contributionCount>0)
   const totalContributions=days.reduce((sum,d)=>sum+d.contributionCount,0)
   const groups=user.contributionsCollection.commitContributionsByRepository||[]
   const byDate=new Map()
   for(const group of groups)for(const {occurredAt,commitCount} of group.contributions.nodes){
     const date=occurredAt.slice(0,10)
     byDate.set(date,(byDate.get(date)||0)+commitCount)
   }
   // Only show per-day commit numbers when all commits are accounted for.
   if(!groups.some(g=>g.contributions.pageInfo.hasNextPage)
     &&days.every(d=>(byDate.get(d.date)||0)<=d.contributionCount)
     &&days.reduce((sum,d)=>sum+(byDate.get(d.date)||0),0)===totalCommitContributions){
     for(const d of days)d.commits=byDate.get(d.date)||0
   }
   // Anonymized contributions are already in the daily counts. Never add them twice.
   const restricted=user.contributionsCollection.restrictedContributionsCount||0
   history.push({year,restricted,totalCommitContributions,contributionCalendar:{totalContributions,weeks:[{contributionDays:days}]}})
 }
 return history
}
