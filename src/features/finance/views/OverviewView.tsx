import {CalendarRange, CircleAlert, CreditCard, Gem, ListChecks, Wallet, TrendingUp, ArrowRight} from 'lucide-react'
import {Metric, Section} from '../FinanceFields'
import {monthLabel, dateLabel} from '../labels'
import {billRemaining,goldUnitsLabel,goldTicks,monthlyBudget} from '../model'

import {formatCurrency as money} from '../../../utils/formatCurrency'
import {today} from '../../../utils/date'
import {ForecastChart} from '../ForecastChart'
import type {FinanceViewModel} from '../viewTypes'
export function OverviewView(props:Pick<FinanceViewModel,'p'|'f'|'timing'|'debt'|'outstanding'|'actual'|'actualRows'|'report'|'month'|'cardMinWarning'|'onNavigate'>){
 const {p,f,timing,debt,outstanding,actual,actualRows,report,month,cardMinWarning,onNavigate}=props
 if(!f)return null
 return <>
   <div className="finance-metrics metrics-primary">
    <Metric title={p.goalMode==='gold'?'Thiếu để đủ vàng':'Còn thiếu mục tiêu'} value={!f.targetConfigured||f.pastCutoff?'—':money(f.gap)} detail={f.targetUnpriced?'Chưa nhập giá vàng':!f.targetConfigured?'Chưa đặt mục tiêu':f.pastCutoff?'Mốc đã qua so với đầu kỳ':p.weddingDate?dateLabel(p.weddingDate):'Mốc 12 tháng · không chốt ngày cưới'} icon={<Gem size={20}/>} onClick={()=>onNavigate('wedding')}/>
    <Metric title="Nợ tham chiếu" value={money(p.cardBalance+debt.remaining)} detail={outstanding.length+' khoản chưa trả + dư thẻ đầu kỳ'} icon={<CreditCard size={20}/>} onClick={()=>onNavigate('debt')}/>
    <Metric title="Chi thực tế tháng" value={money(actual.expense)} detail={'Tháng '+monthLabel(month)+' · '+actualRows.length+' giao dịch'} icon={<ListChecks size={20}/>} onClick={()=>location.hash='#/giao-dich'}/>
    <Metric title="Sinh hoạt kế hoạch" value={money(monthlyBudget(p,month).total)} detail={'Tháng '+monthLabel(month)+' · trần thường '+money(f.budget.total)} icon={<Wallet size={20}/>} onClick={()=>onNavigate('budget')}/>
   </div>
   {(!f.covered||f.shortfall||p.openingNeedsReview||timing&&!timing.ready||timing?.ready&&timing.months.some(r=>r.gap>0)||(!p.cardVerified&&p.cardBalance>0)||cardMinWarning||f.targetUnpriced)&&<div className="attention-strip" role="region" aria-label="Cần lưu ý"><CircleAlert size={21}/><div><strong>Cần kiểm tra</strong><ul>
    {f.targetUnpriced&&<li>Chưa có giá vàng kế hoạch; không thể tính đủ/thiếu mục tiêu.</li>}{p.openingNeedsReview&&<li>Mốc đầu kỳ đã đổi; cần đối chiếu quỹ tiền và vàng đầu kỳ.</li>}{timing&&!timing.ready&&<li>Chưa xác minh thanh khoản đúng hạn: {timing.unknown.join(', ')}.</li>}
    {!f.covered&&<li>{f.pastCutoff?'Mốc mục tiêu trước kỳ dự báo; không thể dự phóng quỹ trong quá khứ.':'Ngày cưới ngoài kỳ dự phóng 36 tháng.'}</li>}
    {timing?.ready&&timing.months.some(r=>r.gap>0)&&<li>Có hạn thanh toán trước khi đủ tiền trong tháng. Xem dự báo theo ngày.</li>}
    {f.rows.some(r=>r.shortfall>0)&&<li>Có tháng thiếu tiền sinh hoạt/nghĩa vụ định kỳ. Khoản thiếu chuyển kỳ sau, không giả định đã vay.</li>}{f.rows.some(r=>r.minimumShortfall>0)&&<li>Có kỳ thiếu tiền trả tối thiểu thẻ. Phần chưa trả vẫn thuộc dư nợ thẻ, không cộng thành khoản thiếu thứ hai.</li>}
    {!p.cardVerified&&p.cardBalance>0&&<li>Dư nợ thẻ chưa xác nhận hiện tại.</li>}
    {cardMinWarning&&<li>Tối thiểu {money(p.cardMinimum)} hạn {dateLabel(p.cardMinimumDue)} chưa xác nhận đã trả.</li>}
   </ul></div><button onClick={()=>onNavigate(f.targetUnpriced?'wedding':timing&&!timing.ready?'budget':'debt')}>{f.targetUnpriced?'Nhập giá vàng':timing&&!timing.ready?'Bổ sung dữ liệu':'Kiểm tra nợ'} <ArrowRight size={15}/></button></div>}
   <div className="overview-grid">
    <Section title="Xu hướng tài chính" icon={<TrendingUp size={19}/>}>
     <p className="caption">12 tháng · số dư cuối tháng · không phải số dư thực tế</p>
     <ForecastChart rows={f.rows.slice(0,12)} target={f.targetConfigured&&p.goalMode!=='gold'?f.wedding.target:0}/>
     <button className="text-action" onClick={()=>onNavigate('months')}>Xem chi tiết từng tháng <ArrowRight size={15}/></button>
    </Section>
    <section className="goal-panel">
     <div className="goal-panel-header"><div><span className="eyebrow">MỤC TIÊU · DỰ PHÓNG</span><h2>{p.goalMode==='gold'?'Ưu tiên vàng cưới':'Quỹ cưới & vàng'}</h2></div><span className="goal-icon"><Gem size={24}/></span></div>
     <strong className="goal-value">{!f.targetConfigured||f.pastCutoff?'—':p.goalMode==='gold'?goldUnitsLabel(f.goldAtCutoff)+' / '+goldUnitsLabel(p.goldUnits)+' chỉ':money(f.weddingFund)}</strong><small>{f.targetUnpriced?'Chưa nhập giá vàng':!f.targetConfigured?'Chưa có mục tiêu được đặt':f.pastCutoff?'Không dùng số dư hiện tại để báo mốc lịch sử':p.goalMode==='gold'?'Số chỉ dự kiến tại mốc · thực tế cần được ghi nhận':'trên '+money(f.wedding.target)}</small>
     <div className="track"><div className="bar" style={{width:(!f.targetConfigured||f.pastCutoff?0:Math.max(0,Math.min(100,p.goalMode==='gold'?(p.goldUnits?f.goldAtCutoff/p.goldUnits*100:0):(f.wedding.target?f.weddingFund/f.wedding.target*100:0))))+'%'}}/></div>
     {f.targetConfigured&&!f.pastCutoff&&<div className="goal-percent"><b>{p.goalMode==='gold'?(p.goldUnits?Math.round(f.goldAtCutoff/p.goldUnits*100):0):(f.wedding.target?Math.max(0,Math.round(f.weddingFund/f.wedding.target*100)):0)}%</b><span>{p.goalMode==='gold'?(f.goldAtCutoff>=p.goldUnits?'Đủ theo dự phóng':'Còn '+goldUnitsLabel((goldTicks(p.goldUnits)-goldTicks(f.goldAtCutoff))/100)+' chỉ theo dự phóng'):f.gap?'Thiếu '+money(f.gap):'Đạt mục tiêu theo dự phóng'}</span></div>}
     <div className="goal-stats"><div><small>Dự kiến hết thẻ</small><b>{p.cardBalance?monthLabel(f.cardClear):'Không có nợ'}</b></div><div><small>Đệm mục tiêu</small><b>{money(p.buffer)}</b></div><div><small>Lãi thẻ ước tính</small><b>{money(f.interestTotal)}</b></div><div><small>Vàng tại mốc dự báo</small><b>{f.pastCutoff?'—':goldUnitsLabel(f.goldAtCutoff)+'/'+goldUnitsLabel(p.goldUnits)+' chỉ'}</b></div></div>
     <button type="button" className="goal-action" onClick={()=>onNavigate('wedding')}>Quản lý mục tiêu <ArrowRight size={16}/></button>
    </section>
   </div>
   <div className="overview-bottom">
    <Section title="Nghĩa vụ sắp tới" icon={<CalendarRange size={18}/>}>
     <div className="section-hint"><span className="badge warning">{debt.overdue.length} quá hạn</span><span className="badge">{debt.next7.length} trong 7 ngày</span></div>
     {outstanding.length?outstanding.slice(0,4).map(b=><div className="due-row" key={b.id}><span className="metric-icon"><CreditCard size={17}/></span><div className="grow"><strong>{b.lender}</strong><small>{b.dueEstimated?monthLabel(b.due.slice(0,7))+' (dự kiến)':dateLabel(b.due)}{!b.dueEstimated&&b.due<today()?' · Quá hạn':''}</small></div><b>{money(billRemaining(b))}</b></div>):<p className="empty">Không có nghĩa vụ chưa trả.</p>}
     <button className="text-action" onClick={()=>onNavigate('debt')}>Toàn bộ lịch trả nợ <ArrowRight size={15}/></button>
    </Section>
    <Section title="Thu chi đã ghi nhận" icon={<ListChecks size={18}/>}>
     <div className="finance-summary"><span>Thu nhập thực tế</span><b>{money(actual.income)}</b><span>Chi thực tế</span><b>{money(actual.expense)}</b><span>Số dư trong tháng</span><b className={actual.balance<0?'bad':''}>{money(actual.balance)}</b><span>Chi thuộc ngân sách sinh hoạt</span><b>{money(report.matched)}</b><span>Chi nợ / cưới / vàng đã liên kết</span><b>{money(report.linkedTotal)}</b><span>Chi chưa khớp danh mục</span><b>{money(report.unmatchedTotal)}</b></div>
     <p className="caption">Dự báo và giao dịch thực tế được tách riêng.</p><a className="text-action" href="#/giao-dich">Mở nhật ký giao dịch <ArrowRight size={15}/></a>
    </Section>
   </div>
 </>
}
