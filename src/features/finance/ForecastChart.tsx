import { useEffect, useRef, useState } from 'react'
import { formatCurrency as money } from '../../utils/formatCurrency'
import type { forecast } from './model'
type Row=ReturnType<typeof forecast>['rows'][number]
const short=new Intl.NumberFormat('vi-VN',{notation:'compact',maximumFractionDigits:1})
const displayMonth=(m:string)=>m.slice(5)+'/'+m.slice(2,4)
/** Shared scale, real negative values retained; clickable data table is the exact-value counterpart. */
export function ForecastChart({rows,target}:{rows:Row[];target:number}){
 const container=useRef<HTMLDivElement>(null)
 const [width,setWidth]=useState(760)
 useEffect(()=>{
   if(!container.current)return
   const el=container.current
   const observer=new ResizeObserver(entries=>{
     const next=Math.floor(entries[0].contentRect.width)
     if(next>0)setWidth(Math.max(260,next))
   })
   observer.observe(el)
   return ()=>observer.disconnect()
 },[rows.length])
 if(!rows.length)return <p className="empty">Chưa có mốc dự phóng.</p>
 const high=Math.max(1,target,...rows.flatMap(r=>[r.fund,r.debt]))
 const low=Math.min(0,...rows.map(r=>r.fund))
 const compact=width<460
 const w=width,h=compact?205:244,left=compact?53:68,right=12,top=14,bottom=30
 const tickCount=Math.min(rows.length,compact?4:7)
 const ticks=new Set(Array.from({length:tickCount},(_,i)=>Math.round(i*(rows.length-1)/Math.max(1,tickCount-1))))
 const x=(i:number)=>left+i*(w-left-right)/Math.max(1,rows.length-1)
 const y=(n:number)=>top+(high-n)/(high-low)*(h-top-bottom)
 const line=(key:'fund'|'debt')=>rows.map((r,i)=>(i?'L':'M')+x(i)+' '+y(r[key])).join(' ')
 const area=line('fund')+' L'+x(rows.length-1)+' '+y(0)+' L'+x(0)+' '+y(0)+' Z'
 return <div className={compact?"forecast-chart chart-compact":"forecast-chart"} ref={container}>
  <div className="chart-legend"><span><i className="legend-fund"/> Quỹ dự kiến</span><span><i className="legend-debt"/> Dư nợ theo lịch</span>{target>0&&<span><i className="legend-target"/> Mục tiêu</span>}</div>
  <svg className="forecast-svg" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Biểu đồ quỹ và dư nợ theo lịch theo tháng, xem số liệu chính xác trong bảng dự báo">
   <defs><linearGradient id="finance-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--accent)" stopOpacity=".25"/><stop offset="100%" stopColor="var(--accent)" stopOpacity=".015"/></linearGradient></defs>
   {[0,1,2,3,4].map(i=>{const value=low+(high-low)*i/4;return <g key={i}><line x1={left} y1={y(value)} x2={w-right} y2={y(value)} stroke="var(--line)"/><text x={left-9} y={y(value)+4} textAnchor="end">{short.format(value)} đ</text></g>})}
   <path d={area} fill="url(#finance-area)"/>
   {target>0&&<line x1={left} x2={w-right} y1={y(target)} y2={y(target)} stroke="var(--muted)" strokeWidth="1.5" strokeDasharray="5 5"/>}
   <path d={line('fund')} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
   <path d={line('debt')} fill="none" stroke="var(--series-2)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>
   {rows.map((r,i)=><g key={r.month}><circle cx={x(i)} cy={y(r.fund)} r="3" fill="var(--accent)"><title>{displayMonth(r.month)} · quỹ {money(r.fund)}</title></circle>{ticks.has(i)&&<text x={x(i)} y={h-8} textAnchor={i===0?'start':i===rows.length-1?'end':'middle'}>{displayMonth(r.month)}</text>}</g>)}
  </svg>
 </div>
}
