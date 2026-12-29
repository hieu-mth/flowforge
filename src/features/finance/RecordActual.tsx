import {useRef,useState,useEffect} from 'react'
import {MoneyInput} from '../transactions/MoneyInput'
import {repository} from '../storage/repository'
import {recordActual,type ActualKind} from './reconciliation'
import {today} from '../../utils/date'
export type RecordRequest={kind:ActualKind;reference:string;label:string;amount:number;date?:string}
export function RecordActual({entry,onClose}:{entry:RecordRequest;onClose:()=>void}){
 const [expectedPlan]=useState(()=>JSON.stringify(repository.get().doc.data.plan))
 const [amount,setAmount]=useState(entry.amount),[date,setDate]=useState(entry.date??today()),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{ref.current?.showModal()},[])
 async function submit(e:React.FormEvent){e.preventDefault();if(busy)return;setBusy(true);try{
  await repository.mutate('Ghi giao dịch '+entry.label,d=>{if(JSON.stringify(d.plan)!==expectedPlan)throw Error('Kế hoạch đã thay đổi ở tab khác. Mở lại khoản ghi nhận.');recordActual(d,entry.kind,entry.reference,amount,date,crypto.randomUUID(),today())})
  ref.current?.close();onClose()
 }catch(e){setError(e instanceof Error?e.message:'Không lưu được.')}finally{setBusy(false)}}
 return <dialog ref={ref} aria-label="Ghi giao dịch liên kết" onClose={onClose}><form className="card stack" onSubmit={submit}><h2>{entry.label}</h2><p className="caption">Ghi một giao dịch thực tế trong sổ, không chuyển tiền và không tự thay đổi số dư thẻ xác nhận.</p>{entry.kind==='gold'?<strong>{amount.toLocaleString('vi-VN')} đ · {date}</strong>:<><MoneyInput label="Số tiền thực trả" value={amount} onChange={setAmount}/><label className="field">Ngày thực trả<input type="date" value={date} max={today()} required onChange={e=>setDate(e.target.value)}/></label></>}{error&&<p role="alert">{error}</p>}<button type="submit" className="primary" disabled={busy||amount<=0||!date||date>today()}>Ghi giao dịch</button><button type="button" disabled={busy} onClick={()=>ref.current?.close()}>Hủy</button></form></dialog>
}
