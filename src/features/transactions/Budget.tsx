import {TriangleAlert} from 'lucide-react'
import {formatCurrency} from '../../utils/formatCurrency'
import {useLedger} from '../storage/useLedger'
import {monthlyBudget} from '../finance/model'
/** Only the finance plan is authoritative. Legacy imported limit remains visible as reference. */
export function Budget({spent,month}:{spent:number;month:string}){
 const {doc}=useLedger(),plan=doc.data.plan
 if(!plan)return <section className="card stack"><h2>Ngân sách sinh hoạt</h2><p>Chưa có kế hoạch tài chính. {doc.data.budget>0&&<>Hạn mức cũ {formatCurrency(doc.data.budget)} chỉ để tham chiếu.</>}</p><a href="#/chi-phi">Thiết lập ngân sách tại Kế hoạch tài chính →</a></section>
 const budget=monthlyBudget(plan,month).total,over=spent>budget
 return <section className="card"><div className="heading"><h2>Ngân sách sinh hoạt</h2><a href="#/chi-phi">{formatCurrency(budget)} · Chỉnh</a></div><div className="track"><div className={over?'bar over':'bar'} style={{width:Math.min(100,spent/Math.max(1,budget)*100)+'%'}}/></div><p className="caption">{over?<><TriangleAlert size={14}/> Vượt {formatCurrency(spent-budget)}</>:'Còn '+formatCurrency(budget-spent)} · chỉ khoản chi thuộc ngân sách</p></section>
}
