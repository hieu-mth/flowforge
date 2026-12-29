import {useState} from 'react'
import {repository} from '../features/storage/repository'
import {useLedger} from '../features/storage/useLedger'
import {assertMonthOpen,type LedgerData} from '../features/storage/schema'
import type {Transaction} from '../types/transaction'
const mapping={'flowforge.transactions':'transactions','flowforge.limits':'limits','flowforge.recurring':'recurring','flowforge.goals':'goals'} as const
type Key=keyof typeof mapping
export function useStoredList<T extends {id:string}>(key:Key,_isItem:(value:unknown)=>value is T){
 const {doc}=useLedger(),field=mapping[key],items=doc.data[field] as unknown as T[]
 const [error,setError]=useState('')
 async function change(reason:string,fn:(list:T[],data:LedgerData)=>void){
  try{await repository.mutate(reason,data=>fn(data[field] as unknown as T[],data));setError('');return true}catch(e){setError(e instanceof Error?e.message:'Không lưu được dữ liệu.');return false}
 }
 return {items,saveFailed:!!error,error,
  upsert:(item:T,expected=items.find(x=>x.id===item.id))=>change('Cập nhật '+field,(list,data)=>{
   const i=list.findIndex(x=>x.id===item.id),previous=list[i]
   if(JSON.stringify(previous)!==JSON.stringify(expected))throw Error('Mục đã thay đổi ở tab khác. Kiểm tra lại trước khi lưu.')
   if(key==='flowforge.transactions'){const t=item as unknown as Transaction;assertMonthOpen(data,t.date);if(previous)assertMonthOpen(data,(previous as unknown as Transaction).date)}
   if(i<0)list.unshift(item);else list[i]=item
  }),
  remove:(id:string,expected=items.find(x=>x.id===id))=>change('Xóa '+field,(list,data)=>{
   const i=list.findIndex(x=>x.id===id);if(i<0||JSON.stringify(list[i])!==JSON.stringify(expected))throw Error('Mục đã thay đổi hoặc bị xóa ở tab khác.')
   if(key==='flowforge.transactions')assertMonthOpen(data,(list[i] as unknown as Transaction).date)
   list.splice(i,1)
  })
 }
}
