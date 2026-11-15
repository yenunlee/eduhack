import {cookies} from 'next/headers'
import {notFound} from 'next/navigation'
import {actor,cookieName} from '@/server/auth'
import {readRow,accessible} from '@/server/store'
import {PrivateReport} from '@/components/report'
export const metadata={title:'Evaluation report'}
export default async function Page({params}:{params:Promise<{id:string}>}){
  const {id}=await params;const user=actor((await cookies()).get(cookieName)?.value)
  if(!accessible(readRow(id),user))notFound()
  return <PrivateReport id={id}/>
}
