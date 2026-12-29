import type {ReactNode} from 'react'
import {Trash2} from 'lucide-react'
import {MoneyInput} from '../transactions/MoneyInput'
import {confirmDialog} from '../../utils/confirmDialog'
export function MoneyField({label,value,onChange,help}:{label:string;value:number;onChange:(n:number)=>void;help?:string}){
 return <label className="field"><span>{label}</span><MoneyInput label={label} value={value} onChange={onChange}/>{help&&<small>{help}</small>}</label>
}
export function TextField({label,value,onChange,type='text'}:{label:string;value:string;onChange:(s:string)=>void;type?:string}){
 return <label className="field"><span>{label}</span><input type={type} value={value} onChange={e=>onChange(e.target.value)}/></label>
}
export function UnitField({label,value,onChange,max=1000,step=1}:{label:string;value:number;onChange:(n:number)=>void;max?:number;step?:number}){
 return <label className="field"><span>{label}</span><input type="number" min="0" max={max} step={step} value={value} onChange={e=>onChange(Math.min(max,Math.max(0,Number(e.target.value)||0)))}/></label>
}
export function Metric({title,value,detail,kind='',icon,onClick}:{title:string;value:string;detail:string;kind?:string;icon?:ReactNode;onClick?:()=>void}){
 const body=<><div className="metric-heading"><small>{title}</small>{icon&&<span className="metric-icon">{icon}</span>}</div><strong>{value}</strong><small>{detail}</small></>
 return onClick?<button type="button" className={'card finance-metric metric-link '+kind} onClick={onClick}>{body}</button>:<div className={'card finance-metric '+kind}>{body}</div>
}
export function Section({title,icon,children}:{title:string;icon?:ReactNode;children:ReactNode}){
 return <section className="card finance-section"><h2>{icon}{title}</h2>{children}</section>
}
export function RemoveButton({label,onRemove}:{label:string;onRemove:()=>void}){return <button className="remove" type="button" aria-label={label} onClick={async()=>{if(await confirmDialog({title:label,message:'Xóa mục này khỏi bản nháp? Chọn Lưu kế hoạch để áp dụng.',confirmText:'Xóa'}))onRemove()}}><Trash2 size={16}/></button>}
