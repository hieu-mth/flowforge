import {CalendarRange, CircleAlert, CreditCard, PiggyBank, TrendingUp, Clock} from 'lucide-react'
import {Metric, Section} from '../FinanceFields'
import {monthLabel, dateLabel} from '../labels'
import {scheduledBillAmount,goldUnitsLabel} from '../model'

import {formatCurrency as money} from '../../../utils/formatCurrency'

import {ForecastChart} from '../ForecastChart'
import type {FinanceViewModel} from '../viewTypes'
export function MonthsView(props:Pick<FinanceViewModel,'p'|'f'|'timing'|'range'|'setRange'|'monthRow'|'setFocusedMonth'>){
 const {p,f,timing,range,setRange,monthRow,setFocusedMonth}=props
 if(!f)return null
 return <>
   <div className="finance-metrics">
    <Metric title={p.weddingDate?'Quỹ dự kiến trước cưới':'Quỹ dự kiến tại mốc 12 tháng'} value={f.pastCutoff?'—':money(f.weddingFund)} detail={f.pastCutoff?'Mốc mục tiêu đã trước đầu kỳ':f.targetUnpriced?'Chưa nhập giá vàng':!f.targetConfigured?'Chưa đặt mục tiêu':'Khoảng thiếu '+money(f.gap)} icon={<PiggyBank size={18}/>}/>
    <Metric title="Hết nợ thẻ dự kiến" value={monthLabel(f.cardClear)} detail={'Lãi ước tính '+money(f.interestTotal)} icon={<CreditCard size={18}/>}/>
    <Metric title="Tháng có rủi ro" value={String(f.rows.filter(r=>r.arrears>0||r.minimumShortfall>0).length)} detail="Còn thiếu dòng tiền nghĩa vụ" icon={<CircleAlert size={18}/>}/>
   </div>
   <div className="overview-grid forecast-overview">
    <Section title="Dòng tiền theo kỳ" icon={<TrendingUp size={18}/>}>
     <div className="segmented" aria-label="Số tháng dự báo">{[6,12,36].map(n=><button key={n} aria-pressed={range===n} onClick={()=>setRange(n)}>{n} tháng</button>)}</div>
     <ForecastChart rows={f.rows.slice(0,range)} target={f.targetConfigured&&p.goalMode!=='gold'?f.wedding.target:0}/>
    </Section>
    {monthRow&&<Section title="Phân bổ tháng đang xem" icon={<CalendarRange size={18}/>}>
     <select aria-label="Tháng chi tiết" value={monthRow.month} onChange={e=>setFocusedMonth(e.target.value)}>{f.rows.map(r=><option key={r.month} value={r.month}>{monthLabel(r.month)}</option>)}</select>
     <div className="finance-summary"><span>Tiền vào</span><b>{money(monthRow.income)}</b><span>Tiền thanh toán đầu kỳ</span><b>{money(monthRow.workingOpening)}</b><span>Dùng tiền đầu kỳ cho nghĩa vụ</span><b>{money(monthRow.workingUsed)}</b><span>Tiền thanh toán còn lại</span><b>{money(monthRow.workingClosing)}</b><span>Sinh hoạt</span><b>{money(monthRow.fixed+monthRow.flexible)}</b><span>Nợ định kỳ</span><b>{money(monthRow.installments)}</b>{monthRow.due.map(b=><div className="summary-row subsummary" key={b.id}><small>{b.lender}</small><small>{money(scheduledBillAmount(b,p.startMonth))}</small></div>)}<span>Bù thiếu kỳ trước</span><b>{money(monthRow.arrearsPayment)}</b><span>Thiếu còn phải bù</span><b className={monthRow.arrears>0?'bad':''}>{money(monthRow.arrears)}</b><span>Tối thiểu đã dự kiến trả</span><b>{money(monthRow.minimumPaid)}</b><span>Thiếu tối thiểu</span><b className={monthRow.minimumShortfall>0?'bad':''}>{money(monthRow.minimumShortfall)}</b><span>Trả thẻ (gồm lãi)</span><b>{money(monthRow.cardPayment)}</b><span>Đệm giữ lại</span><b>{money(monthRow.bufferContribution)}</b><span>Quỹ tháng</span><b className={monthRow.contribution<0?'bad':''}>{money(monthRow.contribution)}</b><span>Quỹ lũy kế</span><b>{money(monthRow.fund)}</b></div>
    </Section>}
   </div>
   <Section title="Dòng tiền theo ngày · kiểm tra khả năng đúng hạn" icon={<Clock size={18}/>}>
    {timing?.ready?<><p className="caption">Ước tính tiền phải có từng ngày, giả định thu nhập cùng ngày đến trước nghĩa vụ. Chi chưa có ngày được phân bổ; khoản tối thiểu chưa đủ được đánh dấu riêng, không giả định đã thanh toán; không phải lịch thanh toán đã xác minh.</p><div className="finance-summary"><span>Thiếu tiền lớn nhất trong kỳ đang xem</span><b>{money(Math.max(0,...timing.months.slice(0,range).map(r=>r.gap)))}</b><span>Tháng thiếu tiền đúng hạn</span><b>{timing.months.slice(0,range).filter(r=>r.gap>0).length}</b></div>{monthRow&&<div className="table-scroll"><table className="finance-table"><thead><tr><th>Ngày</th><th>Nghĩa vụ</th><th>Thu</th><th>Chi</th><th>Tiền còn (ước tính)</th></tr></thead><tbody>{timing.events.filter(e=>e.date.startsWith(monthRow.month)).map((e,i)=><tr key={i} className={e.requiredBalance<0||e.unfunded?'risk-row':''}><td>{dateLabel(e.date)}</td><td>{e.label}{e.estimated?' *':''}</td><td>{money(e.inflow)}</td><td>{money(e.outflow)}</td><td>{money(e.balance)}{e.unfunded? <small> · cần thêm {money(e.unfunded)}</small>:null}</td></tr>)}</tbody></table></div>}</>:<p className="finance-note warning">Chưa thể kiểm tra đúng hạn: {timing?.unknown.join(', ')}. Nhập thông tin trong Ngân sách chi phí.</p>}
   </Section>
   <Section title={'Bảng kế hoạch '+range+' tháng'} icon={<CalendarRange size={18}/>}>
    <p className="caption">Tiền thanh toán đầu kỳ chỉ bù phần nghĩa vụ và tối thiểu thẻ thiếu; phần còn lại giữ riêng. Chi sinh hoạt → nghĩa vụ → tối thiểu thẻ → đệm → trả thêm thẻ → quỹ cưới. Dư nợ theo lịch giả định nghĩa vụ được chi trả; thiếu cần bù được theo dõi riêng và ưu tiên bù trước thẻ. Quỹ gồm tiền mặt + giá vốn vàng; không tính tiền vay mới. Chọn tháng để xem phân bổ.</p>
    <p className="caption forecast-scroll-hint">Vuốt ngang để xem đủ các cột; tháng luôn ghim bên trái. Chọn tháng để đọc chi tiết phía trên.</p><div className="table-scroll" tabIndex={0} role="region" aria-label="Bảng dự báo có thể cuộn ngang"><table className="finance-table forecast-table"><thead><tr>{['Tháng','Tiền vào','Sinh hoạt','Nợ định kỳ','Lãi thẻ','Trả thẻ','Đệm','Quỹ tháng','Quỹ cộng dồn','Dư nợ theo lịch','Thiếu cần bù','Vàng mua'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{f.rows.slice(0,range).map(r=><tr key={r.month} className={(r.arrears>0||r.minimumShortfall>0?'risk-row ':'')+(monthRow?.month===r.month?'selected-row':'')}><td><button className="month-row-button" onClick={()=>setFocusedMonth(r.month)}>{monthLabel(r.month)}</button></td>{[r.income,r.fixed+r.flexible,r.installments,r.interest,r.cardPayment,r.bufferContribution,r.contribution,r.fund,r.debt,r.arrears].map((v,i)=><td key={i} className={v<0?'bad':''}>{money(v)}</td>)}<td>{r.goldBuy?'+'+goldUnitsLabel(r.goldBuy)+' chỉ':'—'}</td></tr>)}</tbody></table></div>
   </Section>
 </>
}
