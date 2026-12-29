import {Gem, Plus} from 'lucide-react'
import {Metric, Section, MoneyField, TextField, UnitField, RemoveButton} from '../FinanceFields'
import {monthLabel, uuid} from '../labels'
import {type FinancePlan,goldValue,goldTicks,goldUnitsLabel} from '../model'
import {MoneyInput} from '../../transactions/MoneyInput'
import {formatCurrency as money} from '../../../utils/formatCurrency'
import {today} from '../../../utils/date'

import type {FinanceViewModel} from '../viewTypes'
export function WeddingView(props:Pick<FinanceViewModel,'p'|'f'|'set'|'purchases'|'updateGold'|'all'|'dirty'|'saving'|'setRecord'|'weddingLinked'|'updateWedding'>){
 const {p,f,set,purchases,updateGold,all,dirty,saving,setRecord,weddingLinked,updateWedding}=props
 return <>
   <Section title="Mục tiêu và vàng cưới" icon={<Gem size={18}/>}>
    <div className="fields">
     <label className="field">Ưu tiên mục tiêu<select aria-label="Chế độ mục tiêu" value={p.goalMode??'wedding'} onChange={e=>set('goalMode',e.target.value as 'wedding'|'gold')}><option value="gold">Đủ số chỉ vàng trước</option><option value="wedding">Tổng ngân sách cưới</option></select></label>
     <TextField label="Ngày cưới (có thể để trống)" type="date" value={p.weddingDate} onChange={v=>set('weddingDate',v)}/>
     <UnitField label="Số chỉ mục tiêu" step={0.01} value={p.goldUnits} onChange={v=>set('goldUnits',v)}/>
     <UnitField label="Số chỉ dự kiến mỗi lần mua" step={0.01} max={1} value={p.goldPurchaseStep??1} onChange={v=>set('goldPurchaseStep',v)}/>
     <MoneyField label="Giá kế hoạch / chỉ" value={p.goldPrice} onChange={v=>set('goldPrice',v)}/>
     <UnitField label="Số chỉ có trước kỳ dự báo" step={0.01} value={p.openingGoldUnits} onChange={v=>set('openingGoldUnits',v)}/>
     <MoneyField label="Giá vốn vàng có trước kỳ" value={p.openingGoldCost} onChange={v=>set('openingGoldCost',v)}/>
    </div>
    {p.openingNeedsReview&&<label className="check"><input type="checkbox" checked={false} onChange={e=>{if(e.target.checked)set('openingNeedsReview',false)}}/> Đã cập nhật và đối chiếu tiền quỹ, vàng đầu kỳ tại mốc mới</label>}
    {f&&<><div className="finance-summary"><span>Giá dự toán vàng</span><b>{f.targetUnpriced?'Chưa có giá vàng':money(f.wedding.gold)}</b><span>Quỹ tới mốc {monthLabel(f.cutoff)}</span><b>{f.pastCutoff?'—':money(f.weddingFund)}</b><span>Thiếu so với mục tiêu</span><b>{!f.targetConfigured||f.pastCutoff?'—':money(f.gap)}</b></div><p className="caption">Dự kiến mua theo số chỉ đặt mỗi tháng (tối đa 1 chỉ) khi thẻ đã hết nợ và đủ tiền mặt. Mua vàng chuyển tiền mặt thành giá vốn vàng, không trừ hai lần.</p>{f.rows.filter(r=>r.goldBuy).map(r=><p className="gold-schedule" key={r.month}>{monthLabel(r.month)} · {goldUnitsLabel(r.goldBuy)} chỉ · tiền mặt còn dự kiến {money(r.cash)}</p>)}</>}
   </Section>
   <Section title="Vàng đã mua thực tế" icon={<Gem size={18}/>}>
    <p className="caption">Chỉ nhập giao dịch mua sau mốc bắt đầu, không nhập lặp vàng đầu kỳ. Nhật ký không tự sửa dự phóng; khi chuyển mốc đầu kỳ, cập nhật tiền mặt và giá vốn tương ứng.</p>
    <div className="table-scroll"><table className="finance-table editor-table gold-table"><thead><tr><th>Ngày mua</th><th>Số chỉ</th><th>Giá/chỉ</th><th>Giá vốn</th><th></th></tr></thead><tbody>{purchases.map(g=><tr key={g.id}><td><input type="date" max={today()} aria-label="Ngày mua vàng" value={g.date} onChange={e=>updateGold(g.id,{date:e.target.value})}/></td><td><input type="number" aria-label="Số chỉ đã mua" min="0.01" step="0.01" max="1000" value={g.units} onChange={e=>updateGold(g.id,{units:Number(e.target.value)})}/></td><td><MoneyInput label="Giá mua thực tế" value={g.unitPrice} onChange={v=>updateGold(g.id,{unitPrice:v})}/></td><td>{money(goldValue(g.units,g.unitPrice))}</td><td><button disabled={dirty||saving||g.date>today()||all.some(t=>t.goldPurchaseId===g.id)} onClick={()=>setRecord({kind:'gold',reference:g.id,label:'Ghi mua vàng vào sổ',amount:goldValue(g.units,g.unitPrice),date:g.date})}>{all.some(t=>t.goldPurchaseId===g.id)?'Đã ghi':'Ghi vào sổ'}</button><RemoveButton label={'Xóa lần mua '+g.date} onRemove={()=>set('goldPurchases',purchases.filter(x=>x.id!==g.id))}/></td></tr>)}</tbody></table></div>
    <button onClick={()=>set('goldPurchases',[...purchases,{id:uuid(),date:today(),units:1,unitPrice:0}])}><Plus size={16}/> Ghi lần mua vàng</button>
    <div className="finance-summary"><span>Vàng đầu kỳ + đã ghi nhận</span><b>{goldUnitsLabel((goldTicks(p.openingGoldUnits)+purchases.filter(g=>g.date.slice(0,7)>=p.startMonth&&g.date<=today()).reduce((n,g)=>n+goldTicks(g.units),0))/100)} chỉ</b><span>Giá vốn mua trong kỳ</span><b>{money(purchases.filter(g=>g.date.slice(0,7)>=p.startMonth&&g.date<=today()).reduce((n,g)=>n+goldValue(g.units,g.unitPrice),0))}</b></div>
   </Section>
   <Section title="Ngân sách cưới theo hạng mục">
    <label className="field">Phương án áp dụng<select value={p.weddingMode} onChange={e=>set('weddingMode',e.target.value as FinancePlan['weddingMode'])}><option value="original">Ngân sách gốc</option><option value="alternative">Trần đề xuất (chỉ chọn nếu đồng ý)</option></select></label>
    {f&&<div className="finance-metrics"><Metric title="Gốc" value={f.targetUnpriced?'—':money(f.wedding.original)} detail="Gồm vàng"/><Metric title="Đề xuất" value={f.targetUnpriced?'—':money(f.wedding.alternative)} detail="Chưa phải báo giá"/><Metric title="Dự kiến đủ mục tiêu" value={monthLabel(f.targetMonth)} detail={f.targetUnpriced?'Nhập giá vàng trước':'Nếu không phát sinh mới'}/></div>}
    <div className="table-scroll"><table className="finance-table editor-table wedding-table"><thead><tr><th>Hạng mục (ngoài vàng)</th><th>Gốc</th><th>Đề xuất</th><th>Thực chi trước sổ</th><th>Ghi trong sổ</th><th></th></tr></thead><tbody>{p.wedding.map(w=><tr key={w.id}><td><input aria-label="Tên hạng mục cưới" value={w.name} onChange={e=>updateWedding(w.id,{name:e.target.value})}/></td><td><MoneyInput label={'Gốc '+w.name} value={w.original} onChange={v=>updateWedding(w.id,{original:v})}/></td><td><MoneyInput label={'Đề xuất '+w.name} value={w.alternative} onChange={v=>updateWedding(w.id,{alternative:v})}/></td><td><MoneyInput label={'Thực chi '+w.name} value={w.actual??0} onChange={v=>updateWedding(w.id,{actual:v||null})}/></td><td>{money(weddingLinked(w.id))}</td><td><button disabled={dirty||saving} onClick={()=>setRecord({kind:'wedding',reference:w.id,label:'Ghi chi '+w.name,amount:0})}>Ghi chi</button><RemoveButton label={'Xóa '+w.name} onRemove={()=>set('wedding',p.wedding.filter(x=>x.id!==w.id))}/></td></tr>)}</tbody></table></div>
    <button onClick={()=>set('wedding',[...p.wedding,{id:uuid(),name:'Hạng mục mới',original:0,alternative:0,actual:null}])}><Plus size={16}/> Thêm hạng mục</button>
    <p className="caption">Thực chi đã nhập: {money((f?.wedding.recordedActual??0)+all.filter(t=>t.weddingId).reduce((n,t)=>n+t.amount,0))}. Ghi vào sổ bằng nút Ghi chi; thực chi trước sổ giữ nguyên, không ghi trùng.</p>
   </Section>
 </>
}
