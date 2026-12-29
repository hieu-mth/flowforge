import {useEffect,useState,type ReactNode,type ChangeEvent} from 'react'
import {useLedger} from './useLedger'
import {repository} from './repository'
import {downloadJson,readBackupFile} from './download'
import {parseBackup,preview} from './schema'
import {confirmDialog} from '../../utils/confirmDialog'
export function StorageGate({children}:{children:ReactNode}){
 const {status,error,warning}=useLedger(),[recoveryError,setRecoveryError]=useState('')
 useEffect(()=>{void repository.init()},[])
 async function recover(e:ChangeEvent<HTMLInputElement>){
  const file=e.target.files?.[0];e.target.value='';if(!file)return
  try{const result=await readBackupFile(file);if(!result)return;const raw=result.raw;const info=preview(parseBackup(raw));if(await confirmDialog({title:'Khôi phục kho dữ liệu',message:`Bản sao hợp lệ: ${info.transactions} giao dịch, ${info.bills} kỳ trả nợ, ${info.closedMonths} tháng đã khóa. Giữ bản dữ liệu hỏng trong kho phục hồi. Bạn đã tải dữ liệu gốc chưa?`,confirmText:'Khôi phục'}))await repository.recover(raw)}
  catch(e){setRecoveryError(e instanceof Error?e.message:'Không khôi phục được.')}
 }
 if(status==='ready')return <>{warning&&<aside className="storage-warning" role="alert">{warning}</aside>}{children}</>
 return <main className="storage-gate"><section className="card stack"><h1>FlowForge · Kho dữ liệu</h1>{status==='loading'?<p role="status">Đang mở kho dữ liệu riêng tư…</p>:<><p role="alert">{error}</p><p>Không tự động xóa dữ liệu. Tải dữ liệu gốc trước khi khôi phục từ một bản sao hợp lệ.</p><button onClick={()=>void repository.init()}>Thử lại</button>{repository.verifiedRecovery()&&<button onClick={()=>downloadJson('flowforge-backup-v2.json',repository.verifiedRecovery())}>Tải bản sao dữ liệu đã xác minh</button>}<button onClick={()=>downloadJson('flowforge-du-lieu-goc.json',repository.recoveryRaw())}>Tải bản dữ liệu gốc thô</button><label className="file-action">Nhập bản sao hợp lệ để phục hồi<input type="file" accept="application/json,.json" onChange={recover}/></label>{recoveryError&&<p role="alert">{recoveryError}</p>}</>}</section></main>
}
