import {ListChecks, PiggyBank, Plus, SlidersHorizontal, Wallet, TrendingUp} from 'lucide-react'
import {Metric, Section, MoneyField, TextField, UnitField, RemoveButton} from '../FinanceFields'
import {monthLabel, uuid} from '../labels'
import {budgetTotals, monthlyBudget, type BudgetLine} from '../model'
import {MoneyInput} from '../../transactions/MoneyInput'
import {formatCurrency as money} from '../../../utils/formatCurrency'


import type {FinanceViewModel} from '../viewTypes'
export function BudgetView(props:Pick<FinanceViewModel,'p'|'set'|'report'|'month'|'spendByName'|'updateBudget'>){
 const {p,set,report,month,spendByName,updateBudget}=props
 const monthCap=monthlyBudget(p,month).total
 return <>
   <div className="finance-metrics">
    <Metric title="Trần sinh hoạt" value={money(monthCap)} detail={month===p.startMonth?"Đã áp dụng giảm tháng đầu":"Cố định + linh hoạt"} icon={<Wallet size={18}/>}/>
    <Metric title="Chi đã ghi nhận trong nhóm" value={money(report.matched)} detail={'Tháng '+monthLabel(month)} icon={<ListChecks size={18}/>}/>
    <Metric title="Dư trần theo nhóm" value={money(monthCap-report.matched)} detail={report.over.length+' mục vượt trần gốc'} icon={<SlidersHorizontal size={18}/>}/>
    <Metric title="Giảm so với mức cũ" value={money(report.proposedReduction)} detail="Chỉ tính mục có số cũ" icon={<TrendingUp size={18}/>}/>
   </div>
   <Section title="Thiết lập thu nhập và quỹ" icon={<PiggyBank size={18}/>}>
    <div className="fields">
      <TextField label="Tháng bắt đầu dự báo" type="month" value={p.startMonth} onChange={v=>{if(v!==p.startMonth){set('startMonth',v);set('workingOpeningCash',null);set('openingNeedsReview',true);set('cardVerified',false);set('firstFixedReduction',0);set('firstFlexibleReduction',0)}}}/>
      <UnitField label="Ngày nhận lương (0 = chưa xác định)" value={p.salaryDay??0} max={31} onChange={v=>set('salaryDay',v)}/>
      <MoneyField label="Lương thực nhận mỗi tháng" value={p.salary} onChange={v=>set('salary',v)}/>
      <MoneyField label="Thưởng một lần" value={p.bonus} onChange={v=>set('bonus',v)}/>
      <UnitField label="Ngày nhận thưởng (0 = chưa xác định)" value={p.bonusDay??0} max={31} onChange={v=>set('bonusDay',v)}/>
      <TextField label="Tháng nhận thưởng" type="month" value={p.bonusMonth} onChange={v=>set('bonusMonth',v)}/>
      <MoneyField label="Tiền quỹ đầu kỳ" value={p.openingCash} onChange={v=>set('openingCash',v)}/>
      <div className="field"><MoneyField label="Tiền thanh toán đầu kỳ (ngoài quỹ cưới)" value={p.workingOpeningCash??0} onChange={v=>set('workingOpeningCash',v)}/><label className="check"><input type="checkbox" checked={p.workingOpeningCash!==undefined&&p.workingOpeningCash!==null} onChange={e=>set('workingOpeningCash',e.target.checked?0:null)}/> Đã xác nhận (0 cũng là số dư)</label></div>
      <MoneyField label="Đệm giữ riêng" value={p.buffer} onChange={v=>set('buffer',v)}/>
    </div>
   </Section>
   <Section title="Chi tiết trần chi tiêu" icon={<SlidersHorizontal size={18}/>}>
    <p className="caption">Trần từng mục là mức thông thường; giảm tháng đầu áp dụng ở tổng nhóm, không tự gán vào từng hạng mục. Trần dùng để dự báo, không phải chi thực tế. Ngày chi 0 = chưa biết, phân bổ ước tính. Sửa từng hạng mục nếu cần.</p>
    <div className="table-scroll"><table className="finance-table editor-table budget-table"><thead><tr><th>Hạng mục</th><th>Nhóm</th><th>Trước đây</th><th>Trần/tháng</th><th>Ngày chi</th><th>Thực chi {monthLabel(month)}</th><th>Còn / vượt</th><th></th></tr></thead><tbody>
    {p.budgets.map((b,i)=><tr key={b.id}><td><input aria-label={'Tên chi phí '+(i+1)} value={b.name} onChange={e=>updateBudget(b.id,{name:e.target.value})}/></td><td><select aria-label={'Nhóm '+b.name} value={b.group} onChange={e=>updateBudget(b.id,{group:e.target.value as BudgetLine['group']})}><option value="fixed">Cố định</option><option value="flexible">Linh hoạt</option></select></td><td><MoneyInput label={'Chi trước đây '+b.name} value={b.previous??0} onChange={v=>updateBudget(b.id,{previous:v})}/></td><td><MoneyInput label={'Trần '+b.name} value={b.cap} onChange={v=>updateBudget(b.id,{cap:v})}/></td><td>{b.group==='fixed'?<input type="number" min="0" max="31" aria-label={'Ngày chi '+b.name} value={b.dueDay??0} onChange={e=>updateBudget(b.id,{dueDay:Number(e.target.value)})}/>:<small>Phân bổ</small>}</td><td className={spendByName(b.name)>b.cap?'bad':''}>{money(spendByName(b.name))}<div className="track mini-track"><div className={'bar '+(spendByName(b.name)>b.cap?'over':'')} style={{width:Math.min(100,spendByName(b.name)/Math.max(1,b.cap)*100)+'%'}}/></div></td><td className={spendByName(b.name)>b.cap?'bad':''}>{money(b.cap-spendByName(b.name))}</td><td><RemoveButton label={'Xóa '+b.name} onRemove={()=>set('budgets',p.budgets.filter(x=>x.id!==b.id))}/></td></tr>)}
    </tbody></table></div>
    <button onClick={()=>set('budgets',[...p.budgets,{id:uuid(),name:'Hạng mục mới '+(p.budgets.length+1),group:'fixed',cap:0,previous:null}])}><Plus size={16}/> Thêm khoản chi</button>
    <div className="finance-summary"><span>Cố định</span><b>{money(budgetTotals(p).fixed)}</b><span>Linh hoạt</span><b>{money(budgetTotals(p).flexible)}</b><span>Tổng trần</span><b>{money(budgetTotals(p).total)}</b><span>Chi nợ / cưới / vàng đã liên kết</span><b>{money(report.linkedTotal)}</b><span>Chi chưa khớp danh mục</span><b>{money(report.unmatchedTotal)}</b></div><small>Thực chi theo ID danh mục hoặc trùng tên và tháng đang chọn; khoản chưa phân loại không gán tự động. Trần và dự báo không thay đổi theo nhật ký.</small>{report.outside.length>0&&<div className="outside-list"><strong>Chưa khớp danh mục</strong>{report.outside.slice(0,8).map(([name,amount])=><div className="heading" key={name}><span>{name}</span><b>{money(amount)}</b></div>)}<a href="#/giao-dich">Đối chiếu giao dịch →</a></div>}
   </Section>
   <Section title="Giảm chi tháng đầu">
    <div className="fields"><MoneyField label="Giảm cố định" value={p.firstFixedReduction} onChange={v=>set('firstFixedReduction',v)}/><MoneyField label="Giảm linh hoạt" value={p.firstFlexibleReduction} onChange={v=>set('firstFlexibleReduction',v)}/></div>
    <p className="finance-note">Sinh hoạt tháng đầu: {money(budgetTotals(p).first)}. Chỉ giảm nếu khả thi; nhập 0 nếu không chắc chắn. Khi đổi mốc dự báo, mức giảm một lần được đặt lại 0.</p>
   </Section>
 </>
}
