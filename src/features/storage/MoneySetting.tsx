import {useState} from 'react'
import {MoneyInput} from '../transactions/MoneyInput'
/** Explicit, compare-and-swap setting edit. A concurrent update never silently wins. */
export function MoneySetting({label,value,onSave}:{label:string;value:number|null;onSave:(next:number,expected:number|null)=>Promise<boolean>}){
 const [draft,setDraft]=useState<{base:number|null;value:number}|null>(null)
 const [busy,setBusy]=useState(false)
 const shown=draft?.value??value??0
 const conflict=draft!==null&&value!==draft.base
 return <div className="field"><span>{label}</span><div className="inline-actions"><MoneyInput label={label} value={shown} disabled={busy} onChange={v=>setDraft(old=>({base:old?old.base:value,value:v}))}/><button type="button" disabled={busy||!draft||conflict} onClick={async()=>{if(!draft)return;setBusy(true);try{if(await onSave(draft.value,draft.base))setDraft(null)}finally{setBusy(false)}}}>Lưu</button>{draft&&<button type="button" onClick={()=>setDraft(null)}>Hủy</button>}</div>{conflict&&<small role="alert">Đã có phiên bản mới ở tab khác. Hủy bản nháp để xem lại.</small>}{value===null&&!draft&&<small>Chưa xác nhận</small>}</div>
}
