import {today} from '../../utils/date'
import {emptyData,isDocument,isLedgerData,makeDocument,migrateLegacy,parseBackup,type LedgerData,type Document,type Snapshot,legacyKeys} from './schema.ts'
// Stable historical identifier: FinPath must continue opening the original FlowForge ledger.
const DB='flowforge-finance',STORE='state',HISTORY='history'
const request=<T>(r:IDBRequest<T>)=>new Promise<T>((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
const finished=(tx:IDBTransaction)=>new Promise<void>((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error??Error('Giao dịch lưu trữ đã hủy.'));tx.onerror=()=>reject(tx.error??Error('Lỗi lưu trữ.'))})
export type StoreState={status:'loading'|'ready'|'error';doc:Document;error:string;warning?:string}
export type SnapshotMeta=Omit<Snapshot,'doc'>&{revision:number}
class Repository{
 private state:StoreState={status:'loading',doc:makeDocument(emptyData()),error:''}
 private db?:IDBDatabase
 private opening?:Promise<void>
 private channel?:BroadcastChannel
 private listeners=new Set<()=>void>()
 private rawRecovery:unknown=null
 get=()=>this.state
 subscribe=(fn:()=>void)=>{this.listeners.add(fn);return()=>{this.listeners.delete(fn)}}
 private publish(s:StoreState){this.state=s;for(const l of this.listeners)l()}
 private accept(doc:Document){if(doc.revision>=this.state.doc.revision||this.state.status!=='ready'){this.rawRecovery=doc;this.publish({status:'ready',doc,error:'',warning:this.state.warning})}}
 init=async()=>{
  if(this.opening)return this.opening
  this.opening=(async()=>{
   this.publish({...this.state,status:'loading',error:''})
   try{
    const open=indexedDB.open(DB,1)
    open.onupgradeneeded=()=>{const db=open.result;db.createObjectStore(STORE);db.createObjectStore(HISTORY,{keyPath:'id'})}
    const db=await request(open);this.db=db
    db.onversionchange=()=>{db.close();this.opening=undefined;this.db=undefined;this.publish({...this.state,status:'error',error:'Dữ liệu đã thay đổi phiên bản. Hãy tải lại trang.'})}
    // Read/initialize the active store independently of optional snapshot writes.
    // A quota failure in history must not prevent opening or exporting a valid ledger.
    const tx=db.transaction(STORE,'readwrite'),done=finished(tx);void done.catch(()=>{})
    let doc:unknown
    try{
     doc=await request(tx.objectStore(STORE).get('active'))
     this.rawRecovery=doc??null
     if(doc===undefined){doc=makeDocument(migrateLegacy(localStorage));this.rawRecovery=doc;tx.objectStore(STORE).put(doc,'active')}
     if(!isDocument(doc))throw Error('Bản dữ liệu không hợp lệ. Không tự xóa hay ghi đè dữ liệu.')
     await done
    }catch(error){try{tx.abort()}catch{/* already finished */};await done.catch(()=>{});throw error}
    this.accept(doc)
    try{await this.snapshotOnOpen(db)}catch{this.publish({...this.state,warning:'Không tạo được bản sao tự động. Hãy tải bản sao ra file.'})}
    this.channel?.close()
    if(typeof BroadcastChannel!=='undefined'){this.channel=new BroadcastChannel(DB);this.channel.onmessage=()=>{void this.refresh()}}
    window.removeEventListener('focus',this.refresh);window.addEventListener('focus',this.refresh)
    window.removeEventListener('storage',this.legacyChanged);window.addEventListener('storage',this.legacyChanged)
    document.removeEventListener('visibilitychange',this.refresh);document.addEventListener('visibilitychange',this.refresh)
   }catch(e){this.db?.close();this.db=undefined;this.opening=undefined;this.publish({...this.state,status:'error',error:e instanceof Error?e.message:'Không mở được kho dữ liệu.'})}
  })()
  return this.opening
 }
 private async snapshotOnOpen(db:IDBDatabase){
  // Read the latest active record within the same transaction so another tab's
  // newer revision cannot be replaced by a stale daily snapshot.
  const tx=db.transaction([STORE,HISTORY],'readwrite'),done=finished(tx);void done.catch(()=>{})
  try{
   const current=await request(tx.objectStore(STORE).get('active'))
   if(!isDocument(current))throw Error('Kho dữ liệu thay đổi trong lúc mở.')
   await this.daily(tx.objectStore(HISTORY),current)
   await done;this.accept(current)
  }catch{
   try{tx.abort()}catch{/* already finished */};await done.catch(()=>{})
   this.publish({...this.state,warning:'Không tạo được bản sao tự động. Dữ liệu chính vẫn có thể đọc; hãy tải bản sao ra file trước khi tiếp tục.'})
  }
 }
 private async daily(store:IDBObjectStore,doc:Document){
  const id='daily-'+today()
  if(!(await request(store.getKey(id))))store.put({id,createdAt:new Date().toISOString(),reason:'Bản sao tự động theo ngày',doc,kind:'daily'} satisfies Snapshot)
  const keys=(await request(store.getAllKeys())).map(String)
  const size=Math.max(1,JSON.stringify(doc).length*2)
  const capacity=Math.max(2,Math.floor(48_000_000/size))
  const dailyMax=Math.max(1,Math.min(7,Math.floor(capacity/3)))
  const changeMax=Math.max(1,Math.min(20,capacity-dailyMax))
  const dayKeys=keys.filter(k=>k.startsWith('daily-')).sort().reverse()
  const changeKeys=keys.filter(k=>k.startsWith('change-')).sort((a,b)=>Number(b.slice(7))-Number(a.slice(7)))
  for(const key of [...dayKeys.slice(dailyMax),...changeKeys.slice(changeMax)])store.delete(key)
 }
 private legacyChanged=(e:StorageEvent)=>{if(e.key===null||legacyKeys.includes(e.key as typeof legacyKeys[number]))this.publish({...this.state,warning:'Có tab hoặc bản FlowForge cũ thay đổi dữ liệu localStorage. Đóng bản cũ; kho chính mới không tự hợp nhất để tránh ghi đè.'})}
 verifiedRecovery=()=>isDocument(this.rawRecovery)?this.rawRecovery:null
 recoveryRaw=()=>({legacy:Object.fromEntries(legacyKeys.map(k=>{try{return [k,localStorage.getItem(k)]}catch{return [k,'Không đọc được khóa lưu trữ']}})),invalidDocument:this.rawRecovery})
 async recover(raw:unknown){
  const data=parseBackup(raw)
  const open=indexedDB.open(DB,1)
  open.onupgradeneeded=()=>{open.result.createObjectStore(STORE);open.result.createObjectStore(HISTORY,{keyPath:'id'})}
  const db=await request(open)
  try{const tx=db.transaction(STORE,'readwrite'),done=finished(tx);void done.catch(()=>{})
   const store=tx.objectStore(STORE),existing=await request(store.get('active'))
   if(isDocument(existing)){tx.abort();throw Error('Kho dữ liệu hợp lệ đã tồn tại. Khôi phục trong Dữ liệu & sao lưu.')}
   store.put({raw:existing??null,legacy:this.recoveryRaw(),createdAt:new Date().toISOString()},'recovery')
   store.put(makeDocument(data,Date.now()),'active');await done
  }finally{db.close()}
  this.opening=undefined;await this.init()
 }
 refresh=async()=>{
  if(!this.db)return
  try{const tx=this.db.transaction(STORE,'readonly');const doc=await request(tx.objectStore(STORE).get('active'));if(isDocument(doc))this.accept(doc)}
  catch{/* preserve the last verified document; writes still fail closed */}
 }
 async mutate(reason:string,change:(draft:LedgerData,current:Document)=>void,expectedRevision?:number):Promise<Document>{
  if(!this.db||this.state.status!=='ready')throw Error('Kho dữ liệu chưa sẵn sàng.')
  const tx=this.db.transaction([STORE,HISTORY],'readwrite'),done=finished(tx);void done.catch(()=>{})
  try{
   const store=tx.objectStore(STORE),history=tx.objectStore(HISTORY)
   const current=await request(store.get('active'))
   if(!isDocument(current))throw Error('Dữ liệu đang lưu không hợp lệ.')
   if(expectedRevision!==undefined&&current.revision!==expectedRevision)throw Error('Dữ liệu đã đổi ở tab khác. Hãy kiểm tra lại.')
   const draft=structuredClone(current.data);change(draft,current)
   if(!isLedgerData(draft))throw Error('Dữ liệu không hợp lệ (ngày, ID, số tiền hoặc kỳ đã khóa).')
   const next=makeDocument(draft,current.revision+1)
   history.put({id:'change-'+current.revision,createdAt:new Date().toISOString(),reason,doc:current,kind:'change'} satisfies Snapshot)
   store.put(next,'active');await this.daily(history,next);await done
   this.accept(next);this.channel?.postMessage(next.revision);return next
  }catch(error){try{tx.abort()}catch{/* already completed */};await done.catch(()=>{});await this.refresh();if(error instanceof DOMException&&error.name==='QuotaExceededError')this.publish({...this.state,warning:'Không đủ dung lượng lưu. Bản chính trước đó được giữ nguyên; tải bản sao ra file.'});throw error}
 }
 async replace(raw:unknown,expectedRevision:number){return this.mutate('Khôi phục dữ liệu',draft=>{Object.assign(draft,parseBackup(raw,draft))},expectedRevision)}
 async snapshots():Promise<SnapshotMeta[]>{
  if(!this.db)return []
  const tx=this.db.transaction(HISTORY,'readonly'),store=tx.objectStore(HISTORY),keys=await request(store.getAllKeys()),rows:SnapshotMeta[]=[]
  for(const key of keys){const x=await request(store.get(key)) as Snapshot;if(x&&isDocument(x.doc))rows.push({id:x.id,createdAt:x.createdAt,reason:x.reason,kind:x.kind,revision:x.doc.revision})}
  return rows.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)||b.revision-a.revision)
 }
 async snapshot(id:string):Promise<Document>{if(!this.db)throw Error('Kho dữ liệu chưa sẵn sàng.');const tx=this.db.transaction(HISTORY,'readonly'),x=await request(tx.objectStore(HISTORY).get(id)) as Snapshot|undefined;if(!x||!isDocument(x.doc))throw Error('Bản sao không còn hoặc không hợp lệ.');return x.doc}
}
export const repository=new Repository()
