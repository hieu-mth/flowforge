import {useEffect,useState,type ChangeEvent} from 'react'
import {DatabaseBackup,Download,History,Upload,ShieldCheck} from 'lucide-react'
import {repository,type SnapshotMeta} from './repository'
import {useLedger} from './useLedger'
import {downloadJson} from './download'
import {parseBackup,preview} from './schema'
import {confirmDialog} from '../../utils/confirmDialog'
export function DataCenter(){
 const {doc}=useLedger()
 const [history,setHistory]=useState<SnapshotMeta[]>([])
 const [error,setError]=useState('')
 const [busy,setBusy]=useState(false)
 const [persisted,setPersisted]=useState<boolean|null>(null)
 const [storageHint,setStorageHint]=useState('')
 useEffect(()=>{let active=true;void navigator.storage?.persisted?.().then(v=>{if(active)setPersisted(v)}).catch(()=>{});return()=>{active=false}},[])
 const [pending,setPending]=useState<{raw:unknown;revision:number;preview:ReturnType<typeof preview>;title:string}|null>(null)
 useEffect(()=>{let active=true;void repository.snapshots().then(s=>{if(active)setHistory(s)}).catch(()=>{if(active)setError('Không đọc được lịch sử bản sao.')});return()=>{active=false}},[doc.revision])
 function prepare(raw:unknown,title:string){
  try{const data=parseBackup(raw,doc.data);setPending({raw,revision:doc.revision,preview:preview(data),title});setError('')}catch(e){setError(e instanceof Error?e.message:'Không đọc được bản sao.')}
 }
 async function pick(e:ChangeEvent<HTMLInputElement>){const file=e.target.files?.[0];e.target.value='';if(!file)return;try{if(file.size>20_000_000)throw Error('File lớn hơn 20 MB.');prepare(JSON.parse(await file.text()),file.name)}catch(e){setError(e instanceof Error?e.message:'File không hợp lệ.')}}
 async function apply(){if(!pending||busy)return
  if(!await confirmDialog({title:'Khôi phục toàn bộ dữ liệu',message:'Thay thế bản đang hoạt động. Hệ thống giữ bản cũ trong lịch sử; nên tải bản sao ra file trước.',confirmText:'Khôi phục'}))return
  setBusy(true)
  try{await repository.replace(pending.raw,pending.revision);setPending(null);setError('Đã khôi phục. Bản trước đó nằm trong lịch sử.')}catch(e){setError(e instanceof Error?e.message:'Không khôi phục được.')}finally{setBusy(false)}
 }
 return <div className="data-center">
  <section className="card stack"><h2><ShieldCheck size={19}/> Kho dữ liệu riêng tư</h2><p>IndexedDB lưu giao dịch, kế hoạch, kỳ đã chốt và bản sao có phiên bản trên thiết bị. Không tự đồng bộ hoặc mã hóa file xuất; mất trình duyệt có thể mất dữ liệu. Tải bản sao riêng và giữ an toàn.</p><p className="caption">{persisted===true?'Trình duyệt xác nhận lưu bền vững (vẫn có thể mất khi xóa dữ liệu thủ công).':persisted===false?'Kho dữ liệu chưa được trình duyệt xác nhận lưu bền vững.':'Chưa kiểm tra quyền lưu bền vững của trình duyệt.'}</p>{persisted!==true&&navigator.storage?.persist&&<button type="button" onClick={async()=>{try{const ok=await navigator.storage.persist();setPersisted(ok);setStorageHint(ok?'Đã xác nhận lưu bền vững.':'Trình duyệt không cấp quyền; hãy giữ backup ngoài thiết bị.')}catch{setStorageHint('Không thể kiểm tra quyền lưu bền vững.')}}}>Yêu cầu lưu bền vững</button>}{storageHint&&<small role="status">{storageHint}</small>}<small>Phiên bản dữ liệu {doc.revision} · {new Date(doc.updatedAt).toLocaleString('vi-VN')}</small>
   <div className="finance-toolbar"><button onClick={()=>downloadJson('flowforge-backup-v2.json',doc)}><Download size={16}/> Tải toàn bộ dữ liệu</button><label className="file-action"><Upload size={16}/> Nhập bản sao lưu<input type="file" accept="application/json,.json" onChange={pick}/></label></div>
   {error&&<p role="status" className="finance-note">{error}</p>}
   {pending&&<div className="card stack"><h2>Kiểm tra trước khi khôi phục</h2><strong>{pending.title}</strong><div className="finance-summary"><span>Giao dịch</span><b>{pending.preview.transactions}</b><span>Kỳ trả nợ</span><b>{pending.preview.bills}</b><span>Mục tiêu khác</span><b>{pending.preview.goals}</b><span>Tháng đã chốt</span><b>{pending.preview.closedMonths}</b><span>Kế hoạch</span><b>{pending.preview.hasPlan?'Có':'Không'}</b></div><div className="inline-actions"><button className="primary" disabled={busy||pending.revision!==doc.revision} onClick={()=>void apply()}>Xác nhận khôi phục</button><button disabled={busy} onClick={()=>setPending(null)}>Hủy</button></div>{pending.revision!==doc.revision&&<small>Dữ liệu đã đổi. Chọn lại bản sao để kiểm tra phiên bản mới.</small>}</div>}
  </section>
  <section className="card stack"><h2><History size={19}/> Lịch sử khôi phục tự động</h2><p className="caption">Giữ tối đa 20 bản trước thay đổi và 7 bản theo ngày, tự giảm theo dung lượng. Đây là bản sao trong cùng trình duyệt, không thay thế file sao lưu ngoài thiết bị.</p>{history.length===0?<p>Chưa có bản sao.</p>:<div className="history-list">{history.map(h=><div className="item" key={h.id}><span className="metric-icon"><DatabaseBackup size={17}/></span><div className="grow"><strong>{h.reason}</strong><small>Phiên bản {h.revision} · {new Date(h.createdAt).toLocaleString('vi-VN')}</small></div><button onClick={async()=>{try{downloadJson('flowforge-backup-'+h.revision+'.json',await repository.snapshot(h.id))}catch(e){setError(e instanceof Error?e.message:'Không tải được bản sao.')}}}>Tải</button><button onClick={async()=>{try{prepare(await repository.snapshot(h.id),'Bản sao phiên bản '+h.revision)}catch(e){setError(e instanceof Error?e.message:'Không đọc được bản sao.')}}}>Khôi phục</button></div>)}</div>}</section>
 </div>
}
