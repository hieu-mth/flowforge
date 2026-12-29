import {Component,type ReactNode} from 'react'
import {repository} from './repository'
import {downloadJson} from './download'
/** An unexpected rendering failure must not turn into automatic deletion or a blank screen. */
export class RecoveryBoundary extends Component<{children:ReactNode},{failed:boolean}>{
 state={failed:false}
 static getDerivedStateFromError(){return {failed:true}}
 render(){if(!this.state.failed)return this.props.children
  return <main className="storage-gate"><section className="card stack"><h1>FlowForge · Lỗi hiển thị</h1><p role="alert">Dữ liệu không tự bị xóa. Tải bản dữ liệu đã xác minh hoặc thử mở lại trang.</p><button onClick={()=>downloadJson('flowforge-backup-khoi-phuc.json',repository.get().doc)}>Tải bản sao hiện tại</button><button onClick={()=>location.reload()}>Mở lại FlowForge</button></section></main>
 }
}
