import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {blankPlan} from '../src/features/finance/model.ts'
import {makeDocument,emptyData} from '../src/features/storage/schema.ts'

const server=await createServer({server:{host:'127.0.0.1',port:0}})
await server.listen()
const port=server.httpServer.address().port
const url='http://127.0.0.1:'+port
const duplicate=await createServer({server:{host:'127.0.0.1',port}})
try{await assert.rejects(()=>duplicate.listen(),/already in use|in use/i)}finally{await duplicate.close()}
console.log('Busy port fails instead of opening a new storage origin')
const browser=await chromium.launch(process.env.FLOWFORGE_CHROMIUM?{executablePath:process.env.FLOWFORGE_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--single-process']}:{})
try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true})
 const page=await ctx.newPage();page.setDefaultTimeout(20000)
 await page.goto(url)
 const plan={...blankPlan('2027-01-01'),goldUnits:5,goldPrice:14_000_001,cardMinimum:1000,cardMinimumDue:'2027-01-10',cardMinimumConfirmed:true,firstFixedReduction:300,budgets:[{id:'b',name:'Mẫu',group:'fixed',cap:1000,previous:null}],wedding:[{id:'w',name:'Mẫu cưới',original:100,alternative:80,actual:null}]}
 await page.getByLabel('Nhập kế hoạch JSON').setInputFiles({name:'sample.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(plan))})
 await page.locator('.goal-panel').waitFor()
 await page.evaluate(()=>location.hash='#/cuoi-vang')
 await page.getByLabel('Số chỉ có trước kỳ dự báo').fill('0.5')
 await page.getByLabel('Số chỉ dự kiến mỗi lần mua').fill('0.5')
 assert.equal(await page.getByRole('button',{name:'Lưu kế hoạch',exact:true}).isEnabled(),true)
 await page.getByRole('button',{name:'Lưu kế hoạch',exact:true}).click()
 await page.getByText('Đã lưu trên thiết bị',{exact:true}).waitFor()
 assert.equal(await page.locator('.wedding-table tbody tr').first().evaluate(e=>getComputedStyle(e).display),'grid')
 await page.reload()
 await page.getByLabel('Số chỉ có trước kỳ dự báo').waitFor()
 assert.equal(await page.getByLabel('Số chỉ có trước kỳ dự báo').inputValue(),'0.5')
 await page.evaluate(()=>location.hash='#/no')
 await page.getByLabel('Tối thiểu kỳ sao kê').fill('1200')
 assert.equal(await page.getByLabel('Đã xác nhận ngân hàng nhận khoản tối thiểu').isChecked(),false)
 await page.getByRole('button',{name:'Lưu kế hoạch',exact:true}).click()
 await page.getByText('Đã lưu trên thiết bị',{exact:true}).waitFor()
 await page.evaluate(()=>location.hash='#/chi-phi')
 await page.getByLabel('Tháng bắt đầu dự báo').fill('2027-02')
 assert.equal(await page.getByLabel('Giảm cố định',{exact:true}).inputValue(),'')
 await page.getByRole('button',{name:'Lưu kế hoạch',exact:true}).click()
 await page.getByText('Đã lưu trên thiết bị',{exact:true}).waitFor()
 console.log('Fractional gold, minimum confirmation reset and one-time budget reset verified')
 await page.evaluate(()=>location.hash='#/du-lieu')
 // Restore a large synthetic ledger through exactly the same JSON import as exported.
 const large=makeDocument({...emptyData(),transactions:Array.from({length:20000},(_,i)=>({id:'large-'+i,type:'expense',amount:1,date:'2026-12-01',category:'Mẫu',note:'x'.repeat(1000)}))})
 const bytes=Buffer.from(JSON.stringify(large));assert.ok(bytes.length>20_000_000)
 await page.getByLabel('Nhập bản sao lưu').setInputFiles({name:'large.json',mimeType:'application/json',buffer:bytes})
 await page.getByRole('dialog',{name:'Bản sao dung lượng lớn'}).getByRole('button',{name:'Đọc file'}).click()
 await page.getByRole('button',{name:'Xác nhận khôi phục',exact:true}).click()
 await page.getByRole('dialog',{name:'Khôi phục toàn bộ dữ liệu'}).getByRole('button',{name:'Khôi phục'}).click()
 await page.getByText('Đã khôi phục. Bản trước đó nằm trong lịch sử.',{exact:true}).waitFor({timeout:60000})
 // Corrupt only the optional history path. Active data must still open and export.
 await page.evaluate(async()=>{await new Promise((res,rej)=>{const r=indexedDB.open('flowforge-finance',1);r.onsuccess=()=>{const db=r.result,tx=db.transaction('history','readwrite');tx.objectStore('history').clear();tx.oncomplete=()=>{db.close();res()};tx.onerror=rej};r.onerror=rej})})
 await page.addInitScript(()=>{const old=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){if(this.name==='history')throw new DOMException('Simulated quota failure','QuotaExceededError');return old.apply(this,args)}})
 await page.reload()
 await page.getByText('Không tạo được bản sao tự động.',{exact:false}).waitFor()
 const downloadPromise=page.waitForEvent('download')
 await page.getByRole('button',{name:'Tải toàn bộ dữ liệu'}).click()
 const file=await downloadPromise
 const restored=JSON.parse(readFileSync(await file.path(),'utf8'))
 assert.deepEqual(restored.data,large.data)
 console.log('Large backup roundtrip and active export during optional snapshot quota failure verified')
}finally{await browser.close();await server.close()}
