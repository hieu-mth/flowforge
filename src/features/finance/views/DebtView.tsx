import {CircleAlert, CreditCard, ListChecks, Plus, TrendingUp} from 'lucide-react'
import {Metric, Section, MoneyField, TextField, UnitField, RemoveButton} from '../FinanceFields'
import {monthLabel, uuid} from '../labels'
import {billPaidAmount, billRemaining} from '../model'
import {MoneyInput} from '../../transactions/MoneyInput'
import {formatCurrency as money} from '../../../utils/formatCurrency'
import {today} from '../../../utils/date'

import type {FinanceViewModel} from '../viewTypes'
export function DebtView(props:Pick<FinanceViewModel,'p'|'f'|'debt'|'outstanding'|'cardRecorded'|'dirty'|'saving'|'setRecord'|'set'|'setPlan'|'setNotice'|'billFilter'|'setBillFilter'|'billSearch'|'setBillSearch'|'lenderFilter'|'setLenderFilter'|'billRows'|'billStatus'|'linked'|'updateBill'>){
 const {p,f,debt,outstanding,cardRecorded,dirty,saving,setRecord,set,setPlan,setNotice,billFilter,setBillFilter,billSearch,setBillSearch,lenderFilter,setLenderFilter,billRows,billStatus,linked,updateBill}=props
 return <>
   <div className="finance-metrics">
    <Metric title="Thẻ đầu kỳ" value={money(p.cardBalance)} detail={p.cardVerified?'Đã xác nhận':'Chưa xác nhận'} icon={<CreditCard size={18}/>}/>
    <Metric title="Nghĩa vụ còn lại" value={money(debt.remaining)} detail={outstanding.length+' kỳ chưa hoàn thành'} icon={<ListChecks size={18}/>}/>
    <Metric title="Lãi dự phóng" value={money(f?.interestTotal??0)} detail={'Dự kiến hết thẻ: '+monthLabel(f?.cardClear??null)} icon={<TrendingUp size={18}/>}/>
    <Metric title="Quá hạn xác định" value={money(debt.overdue.reduce((n,b)=>n+billRemaining(b),0))} detail={debt.overdue.length+' kỳ quá hạn (không gồm hạn ước tính)'} icon={<CircleAlert size={18}/>}/>
   </div>
   <Section title="Thẻ tín dụng ưu tiên" icon={<CreditCard size={18}/>}>
    <div className="fields">
     <TextField label="Tên thẻ" value={p.cardName} onChange={v=>{set('cardName',v);set('cardVerified',false);set('cardMinimumConfirmed',false)}}/>
     <MoneyField label="Dư nợ đầu kỳ dự phóng" value={p.cardBalance} onChange={v=>{setPlan({...p,cardBalance:v,cardVerified:false});setNotice('')}}/>
     <UnitField label="Lãi suất năm (%) tham chiếu" value={p.cardApr} max={100} step={0.1} onChange={v=>set('cardApr',v)}/>
     <TextField label="Ngày ghi nhận dư nợ" type="date" value={p.cardAsOf} onChange={v=>{set('cardAsOf',v);set('cardVerified',false)}}/>
     <MoneyField label="Tối thiểu kỳ sao kê" value={p.cardMinimum} onChange={v=>{set('cardMinimum',v);set('cardMinimumConfirmed',false)}}/>
     <TextField label="Hạn thanh toán tối thiểu" type="date" value={p.cardMinimumDue} onChange={v=>{set('cardMinimumDue',v);set('cardMinimumConfirmed',false)}}/>
    </div>
    <label className="check"><input type="checkbox" checked={p.cardVerified} disabled={!p.cardAsOf&&!p.cardVerified} onChange={e=>set('cardVerified',e.target.checked)}/> Đã xác nhận dư nợ tại mốc đầu kỳ</label>
    <label className="check"><input type="checkbox" checked={p.cardMinimumConfirmed} disabled={(!p.cardMinimumDue||!p.cardMinimum)&&!p.cardMinimumConfirmed} onChange={e=>set('cardMinimumConfirmed',e.target.checked)}/> Đã xác nhận ngân hàng nhận khoản tối thiểu</label>
    <label className="field">Ghi chú nguồn và giả định<textarea value={p.sourceNote} maxLength={1000} onChange={e=>set('sourceNote',e.target.value)}/></label>
    <div className="finance-toolbar"><small>Thanh toán thẻ đã ghi sau ngày sao kê: {money(cardRecorded)}. Không tự trừ lần nữa vào dư nợ xác nhận.</small><button disabled={dirty||saving} onClick={()=>setRecord({kind:'card',reference:'',label:'Ghi thanh toán '+p.cardName,amount:0})}>Ghi thanh toán thẻ</button></div>
    <p className="finance-note">Khoản tối thiểu chưa xác nhận được ưu tiên trước đệm, là một phần khoản trả thẻ. Lãi dự phóng = dư đầu kỳ × APR/12; thực tế có thể tính theo ngày. Không tự cộng khoản tối thiểu vào dư nợ. Không có giao dịch mới trong dự báo.</p>
   </Section>
   <Section title="Hóa đơn trả góp và nợ người thân" icon={<ListChecks size={18}/>}>
    <p className="caption">Đánh dấu đã trả chỉ theo thanh toán thật. Nếu toàn bộ số tiền trả trước sổ có ngày xác định, nhập ngày để loại khỏi kỳ dự báo khi đã trả trước mốc; chưa biết ngày thì giữ nguyên dự báo thận trọng. Trả trong kỳ đã ghi sổ dùng Ghi trả, không nhập lặp.</p>
    <div className="filter-bar">
     <input aria-label="Tìm khoản nợ" placeholder="Tìm theo tên hoặc ngày..." value={billSearch} onChange={e=>setBillSearch(e.target.value)}/>
     <select aria-label="Lọc chủ nợ" value={lenderFilter} onChange={e=>setLenderFilter(e.target.value)}><option value="">Tất cả chủ nợ</option>{debt.groups.map(g=><option key={g.name}>{g.name}</option>)}</select>
     <select aria-label="Lọc trạng thái" value={billFilter} onChange={e=>setBillFilter(e.target.value as typeof billFilter)}><option value="all">Tất cả</option><option value="open">Chưa hoàn thành</option><option value="paid">Đã trả đủ</option></select>
     <button onClick={()=>{setBillFilter('all');setLenderFilter('');setBillSearch('');set('bills',[...p.bills,{id:uuid(),lender:'Khoản nợ mới',due:today(),amount:0,paid:false}])}}><Plus size={16}/> Thêm kỳ trả</button>
    </div>
    <div className="table-scroll"><table className="finance-table editor-table debt-table"><thead><tr><th>Khoản nợ</th><th>Hạn trả</th><th>Số tiền gốc</th><th>Đã trả trước sổ</th><th>Ghi trong sổ</th><th>Còn lại</th><th>Trạng thái</th><th></th></tr></thead><tbody>{billRows.map(b=><tr key={b.id}><td><input aria-label="Tên khoản nợ" value={b.lender} onChange={e=>updateBill(b.id,{lender:e.target.value})}/></td><td><input aria-label={'Hạn '+b.lender} type="date" value={b.due} onChange={e=>updateBill(b.id,{due:e.target.value,dueEstimated:false})}/>{b.dueEstimated&&<small>Ngày quy ước</small>}</td><td><MoneyInput label={'Số tiền '+b.lender} value={b.amount} onChange={v=>{const amount=Math.min(billPaidAmount(b),Math.max(0,v-linked(b.id)));updateBill(b.id,{amount:v,paidAmount:amount,paid:v>0&&amount===v,paidDate:amount===billPaidAmount(b)?b.paidDate:undefined})}}/></td><td><MoneyInput label={'Đã trả thực tế '+b.lender+' '+b.due} value={billPaidAmount(b)} onChange={v=>{const amount=Math.min(v,Math.max(0,b.amount-linked(b.id)));updateBill(b.id,{paidAmount:amount,paid:b.amount>0&&amount===b.amount,paidDate:amount===billPaidAmount(b)?b.paidDate:undefined})}}/>{billPaidAmount(b)>0&&<label className="field paid-date"><small>Ngày trả trước sổ (tùy chọn)</small><input aria-label={'Ngày trả trước sổ '+b.lender+' '+b.due} type="date" max={today()} value={b.paidDate??''} onChange={e=>updateBill(b.id,{paidDate:e.target.value&&e.target.value<=today()?e.target.value:undefined})}/></label>}</td><td>{money(linked(b.id))}</td><td><b>{money(billRemaining(billStatus.get(b.id)??b))}</b></td><td><label className={'bill-badge '+((billStatus.get(b.id)??b).paid?'paid':!b.dueEstimated&&b.due<today()?'overdue':'')}><input aria-label={'Đã trả '+b.lender+' '+b.due} type="checkbox" disabled={linked(b.id)>0} checked={(billStatus.get(b.id)??b).paid} onChange={e=>updateBill(b.id,{paid:e.target.checked,paidAmount:e.target.checked?b.amount:0,paidDate:undefined})}/>{(billStatus.get(b.id)??b).paid?'Trả đủ':billPaidAmount(billStatus.get(b.id)??b)>0?'Một phần':'Chưa trả'}</label></td><td><button disabled={dirty||saving||billRemaining(billStatus.get(b.id)??b)===0} onClick={()=>setRecord({kind:'bill',reference:b.id,label:'Ghi trả '+b.lender,amount:billRemaining(billStatus.get(b.id)??b)})}>Ghi trả</button><RemoveButton label={'Xóa khoản '+b.lender} onRemove={()=>set('bills',p.bills.filter(x=>x.id!==b.id))}/></td></tr>)}</tbody></table>{billRows.length===0&&<p className="empty table-empty">Không có khoản phù hợp bộ lọc.</p>}</div>
    <div className="debt-groups">{debt.groups.map(g=><div key={g.name}><small>{g.name} · {g.count} kỳ</small><b>{money(g.remaining)}</b></div>)}</div>
   </Section>
 </>
}
