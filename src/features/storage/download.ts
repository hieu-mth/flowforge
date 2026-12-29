import {confirmDialog} from '../../utils/confirmDialog'
/** Export and import the same JSON format. Large local files are opt-in, not silently rejected. */
export function downloadJson(name:string,data:unknown){const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
export async function readBackupFile(file:File):Promise<{raw:unknown}|null>{
 if(file.size>20_000_000&&!await confirmDialog({title:'Bản sao dung lượng lớn',message:'File này lớn hơn 20 MB. Mở và xác minh có thể cần nhiều bộ nhớ; dữ liệu đang lưu không bị đổi trước khi bạn xác nhận khôi phục.',confirmText:'Đọc file'}))return null
 try{return {raw:JSON.parse(await file.text())}}catch{throw Error('Không đọc được JSON. Kiểm tra định dạng và dung lượng còn trống của thiết bị.')}
}
