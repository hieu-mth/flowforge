import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { blankPlan, forecast } from '../src/features/finance/model.ts'

const plan={...blankPlan('2027-01-01'),goalMode:'wedding',salary:9_000_000,bonus:2_000_000,bonusMonth:'2027-01',weddingDate:'2027-08-01',buffer:500_000,
 cardName:'Thẻ mẫu',cardBalance:5_000_000,cardApr:30,goldPrice:1_000_000,goldUnits:3,
 budgets:[{id:'b1',name:'Điện',group:'fixed',cap:500_000,previous:600_000},{id:'b2',name:'Ăn uống',group:'flexible',cap:1_500_000,previous:null}],
 bills:[{id:'d1',lender:'Ví mẫu',due:'2027-01-10',amount:1_000_000,paid:false},{id:'d2',lender:'Ví mẫu',due:'2027-02-10',amount:500_000,paid:false},{id:'d3',lender:'Khoản khác',due:'2027-03-10',amount:200_000,paid:false}],
 wedding:[{id:'w1',name:'Trang trí',original:5_000_000,alternative:4_000_000,actual:null}]}
const routes=[['#/','Tổng quan tài chính'],['#/chi-phi','Ngân sách chi phí'],['#/no','Nợ & khoản vay'],['#/du-bao','Dự báo dòng tiền'],['#/cuoi-vang','Cưới & vàng'],['#/du-lieu','Dữ liệu & sao lưu'],['#/giao-dich','Giao dịch'],['#/dong-tien','Dòng tiền thực tế'],['#/thong-ke','Thống kê'],['#/ke-hoach','Định kỳ & hạn mức'],['#/muc-tieu','Mục tiêu khác'],['#/doi-soat','Đối soát & chốt tháng']]
const readDocument=page=>page.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('flowforge-finance',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction('state','readonly'),q=tx.objectStore('state').get('active');q.onsuccess=()=>{resolve(q.result);db.close()};q.onerror=()=>reject(q.error)}}))
const server=await createServer({server:{host:'127.0.0.1',port:0},root:process.cwd()})
let browser
const extraServers=[]
async function isolatedOrigin(){const s=await createServer({server:{host:'127.0.0.1',port:0},root:process.cwd()});extraServers.push(s);await s.listen();return 'http://127.0.0.1:'+s.httpServer.address().port}
try{
 await server.listen()
 const port=server.httpServer.address().port
 browser=await chromium.launch(process.env.FLOWFORGE_CHROMIUM?{executablePath:process.env.FLOWFORGE_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--single-process']}:{})
 const context=await browser.newContext({viewport:{width:1920,height:1080},reducedMotion:'reduce',colorScheme:'light',acceptDownloads:true})
 const page=await context.newPage()
 page.setDefaultTimeout(20000)
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 const go=async(hash,title)=>{await page.evaluate(h=>location.hash=h,hash);await page.getByRole('heading',{level:1,name:title,exact:true}).waitFor()}
 await page.goto('http://127.0.0.1:'+port)
 await page.getByRole('heading',{name:'Bắt đầu quản lý tài chính'}).waitFor()
 await page.locator('main input[type=file]').setInputFiles({name:'sample.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(plan))})
 await page.locator('.goal-panel').waitFor()
 const expected=new Intl.NumberFormat('vi-VN').format(forecast(plan).weddingFund)
 assert.ok((await page.locator('.goal-value').innerText()).includes(expected))
 const bounds=await page.locator('.finance-metrics').boundingBox();assert.ok(bounds.width>=1640)
 await go(...routes[1]);await page.getByRole('textbox',{name:'Trần Điện',exact:true}).fill('550000')
 await go(...routes[2]);await page.getByRole('combobox',{name:'Lọc chủ nợ'}).selectOption('Ví mẫu');assert.equal(await page.locator('.debt-table tbody tr').count(),2)
 await page.getByRole('textbox',{name:'Đã trả thực tế Ví mẫu 2027-01-10',exact:true}).fill('250000')
 assert.ok((await page.locator('.debt-table tbody tr').first().innerText()).includes('750.000'))
 await page.getByRole('button',{name:'Lưu kế hoạch',exact:true}).click()
 await go(...routes[1]);assert.equal(await page.getByRole('textbox',{name:'Trần Điện',exact:true}).inputValue(),'550.000')
 await page.reload();await page.getByRole('textbox',{name:'Trần Điện',exact:true}).fill('600000')
 await page.getByRole('button',{name:'Hủy thay đổi',exact:true}).click()
 await page.getByRole('dialog').getByRole('button',{name:'Hủy thay đổi',exact:true}).click()
 await page.getByText('Đã bỏ bản nháp.',{exact:true}).waitFor()
 assert.equal(await page.getByRole('textbox',{name:'Trần Điện',exact:true}).inputValue(),'550.000')
 await page.getByRole('button',{name:'Thêm giao dịch',exact:true}).click()
 await page.getByRole('dialog').getByRole('textbox',{name:'Số tiền'}).fill('110000')
 await page.getByRole('dialog').getByRole('button',{name:'Điện',exact:true}).click()
 await page.getByRole('dialog').getByRole('button',{name:'Thêm khoản chi',exact:true}).click()
 await page.locator('.budget-table').getByText('110.000',{exact:false}).waitFor()
 assert.ok((await page.locator('.budget-table tbody tr').first().innerText()).includes('110.000'))
 await go(...routes[6]);await page.getByRole('combobox',{name:'Danh mục'}).selectOption('Điện')
 await page.getByRole('button',{name:'Sửa Điện',exact:true}).click()
 await page.getByRole('dialog').getByRole('textbox',{name:'Số tiền'}).fill('120000')
 await page.getByRole('dialog').getByRole('button',{name:'Lưu thay đổi',exact:true}).click()
 await page.locator('.transactions-list').getByText('120.000',{exact:false}).waitFor()
 assert.ok((await page.locator('.transactions-list').innerText()).includes('120.000'))
 await go(...routes[3]);assert.equal(await page.locator('.forecast-table tbody tr').count(),12)
 await page.getByRole('button',{name:'36 tháng',exact:true}).click()
 assert.equal(await page.locator('.forecast-table tbody tr').count(),36)
 await page.getByRole('button',{name:'02/2027',exact:true}).click()
 assert.equal(await page.getByRole('combobox',{name:'Tháng chi tiết'}).inputValue(),'2027-02')
 await go(...routes[5]);const prior=await readDocument(page)
 await page.getByLabel('Nhập kế hoạch JSON').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"version":1}')})
 await page.getByText('File không hợp lệ',{exact:false}).waitFor()
 assert.deepEqual(await readDocument(page),prior)
 const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'Tải kế hoạch JSON',exact:true}).click()
 const download=await downloadPromise;assert.equal(JSON.parse(readFileSync(await download.path(),'utf8')).bills[0].paidAmount,250000)
 console.log('Core draft, transaction, forecast and private plan checks passed')
 // Full restore validates all fields before any mutation.
 const invalid=structuredClone(await readDocument(page));invalid.data.transactions.push({id:'invalid',type:'expense',amount:1,date:'2027-99-99',category:'Test'})
 const beforeInvalid=await readDocument(page)
 await page.getByLabel('Nhập bản sao lưu').setInputFiles({name:'bad-restore.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(invalid))})
 await page.locator('.data-center [role=status]').waitFor()
 assert.deepEqual(await readDocument(page),beforeInvalid)
 // Two tabs independently add records; the old implementation lost the first one.
 const other=await context.newPage()
 await other.goto('http://127.0.0.1:'+port+'/#/giao-dich')
 await other.getByRole('heading',{level:1,name:'Giao dịch',exact:true}).waitFor()
 await go(...routes[6])
 async function addTx(screen,amount,kind='expense',date,cat='Điện',note=''){
  await screen.getByRole('button',{name:'Thêm giao dịch',exact:true}).click()
  const dialog=screen.getByRole('dialog',{name:'Thêm giao dịch'})
  await dialog.getByRole('button',{name:kind==='expense'?'Khoản chi':'Khoản thu',exact:true}).click()
  await dialog.getByRole('textbox',{name:'Số tiền'}).fill(String(amount))
  await dialog.getByRole('button',{name:cat,exact:true}).click()
  if(date)await dialog.locator('input[type=date]').fill(date)
  if(note)await dialog.getByRole('textbox',{name:'Ghi chú'}).fill(note)
  await dialog.getByRole('button',{name:kind==='expense'?'Thêm khoản chi':'Thêm khoản thu',exact:true}).click()
  await dialog.waitFor({state:'hidden'})
 }
 await Promise.all([addTx(page,333000),addTx(other,444000)])
 const together=await readDocument(page)
 assert.ok(together.data.transactions.some(t=>t.amount===333000));assert.ok(together.data.transactions.some(t=>t.amount===444000))
 await other.close()
 console.log('Concurrent tab writes preserved both transactions')
 // Recording a verified installment creates one ledger entry and reduces the actual remaining debt.
 await go(...routes[2]);await page.getByRole('combobox',{name:'Lọc chủ nợ'}).selectOption('Ví mẫu')
 await page.locator('.debt-table tbody tr').first().getByRole('button',{name:'Ghi trả',exact:true}).click()
 const paid=page.getByRole('dialog',{name:'Ghi giao dịch liên kết'})
 await paid.getByRole('textbox',{name:'Số tiền thực trả'}).fill('100000')
 await paid.getByRole('button',{name:'Ghi giao dịch',exact:true}).click();await paid.waitFor({state:'hidden'})
 await page.locator('.debt-table tbody tr').first().getByText('650.000',{exact:false}).waitFor()
 const afterPayment=await readDocument(page);assert.equal(afterPayment.data.transactions.filter(t=>t.debtId==='d1').length,1)
 assert.equal(afterPayment.data.plan.bills[0].paidAmount,250000)
 console.log('Linked installment recorded and reconciled')
 // Close elapsed month, prevent edits, then explicitly reopen.
 const past=await page.evaluate(()=>{const d=new Date();d.setMonth(d.getMonth()-1,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')})
 await go(...routes[6]);await addTx(page,1000,'income',past+'-01','Lương','Closure fixture')
 await go('#/doi-soat','Đối soát & chốt tháng')
 await page.getByLabel('Tháng đối soát').fill(past)
 await page.getByRole('textbox',{name:'Số dư thực tế cuối kỳ'}).fill('1000')
 await page.getByRole('checkbox',{name:'Đã đối chiếu số dư với tài khoản/thực tế'}).check()
 await page.getByRole('button',{name:'Khóa tháng đã chốt'}).click()
 await page.getByText('Đã khóa tháng '+past,{exact:true}).waitFor()
 await go(...routes[6]);await page.getByRole('checkbox',{name:'Tất cả các tháng'}).check()
 await page.getByRole('button',{name:'Sửa Lương',exact:true}).click()
 const editing=page.getByRole('dialog',{name:'Sửa giao dịch'})
 await editing.getByRole('textbox',{name:'Số tiền'}).fill('2000')
 await editing.getByRole('button',{name:'Lưu thay đổi'}).click()
 await editing.getByRole('alert').waitFor()
 assert.equal((await readDocument(page)).data.transactions.find(t=>t.note==='Closure fixture').amount,1000)
 await editing.getByRole('button',{name:'Hủy',exact:true}).click()
 await go('#/doi-soat','Đối soát & chốt tháng');await page.getByRole('button',{name:'Mở khóa '+past}).click()
 await page.getByRole('dialog',{name:'Mở khóa tháng'}).getByRole('button',{name:'Mở khóa',exact:true}).click()
 await page.getByText('Đã mở khóa '+past,{exact:true}).waitFor()
 assert.equal((await readDocument(page)).data.closes.length,0)
 console.log('Month lock and reopening verified')
 for(const width of [1920,1440,1024,768,390,320]){
   await page.setViewportSize({width,height:900})
   for(const [hash,title] of routes){await go(hash,title);await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));const s=await page.evaluate(()=>({w:document.documentElement.scrollWidth,v:innerWidth}));assert.ok(s.w<=s.v+1,`Unexpected body overflow ${hash} ${width}: ${s.w}`)}
   console.log('All '+routes.length+' pages fit viewport',width)
 }
 await page.setViewportSize({width:390,height:844});await go(...routes[0])
 await page.getByRole('combobox',{name:'Đi tới trang'}).selectOption('#/chi-phi')
 await page.getByRole('heading',{level:1,name:'Ngân sách chi phí',exact:true}).waitFor()
 assert.equal(await page.locator('.budget-table tbody tr').first().evaluate(e=>getComputedStyle(e).display),'grid')
 await page.emulateMedia({colorScheme:'dark'});await go(...routes[0]);assert.ok(await page.locator('.goal-panel').isVisible())
 // A valid restore previews records and stores the previous revision atomically.
 await go(...routes[5])
 const restoreDoc=structuredClone(await readDocument(page));restoreDoc.data.otherGoalCash=765432
 await page.getByLabel('Nhập bản sao lưu').setInputFiles({name:'valid-restore.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(restoreDoc))})
 await page.getByRole('button',{name:'Xác nhận khôi phục',exact:true}).click()
 await page.getByRole('dialog',{name:'Khôi phục toàn bộ dữ liệu'}).getByRole('button',{name:'Khôi phục',exact:true}).click()
 await page.getByText('Đã khôi phục. Bản trước đó nằm trong lịch sử.',{exact:true}).waitFor()
 assert.equal((await readDocument(page)).data.otherGoalCash,765432)
 assert.ok((await readDocument(page)).revision>restoreDoc.revision)
 console.log('Valid full restore and version bump verified')
 // New browser profile with v1 localStorage: migrate once, preserve raw source.
 const legacyContext=await browser.newContext({viewport:{width:1280,height:900}})
 const oldPlan={...plan,weddingDate:'2026-12-01'}
 await legacyContext.addInitScript(p=>{if(!location.protocol.startsWith('http'))return;localStorage.setItem('flowforge.finance.v1',JSON.stringify(p));localStorage.setItem('flowforge.transactions',JSON.stringify([{id:'legacy-1',type:'income',amount:123456,category:'Lương',date:'2027-01-01'}]))},oldPlan)
 const legacy=await legacyContext.newPage();await legacy.goto(await isolatedOrigin())
 await legacy.locator('.goal-panel').waitFor()
 const legacyDoc=await readDocument(legacy);assert.equal(legacyDoc.data.transactions[0].id,'legacy-1');assert.deepEqual(legacyDoc.data.plan,oldPlan);await legacy.getByText('Mốc mục tiêu trước kỳ dự báo; không thể dự phóng quỹ trong quá khứ.',{exact:true}).waitFor()
 await legacy.reload();await legacy.locator('.goal-panel').waitFor();assert.equal((await readDocument(legacy)).data.transactions.length,1)
 await legacyContext.close()
 console.log('Legacy migration and reload verified')
 // Corrupt legacy data fails closed; recovery preview does not silently overwrite.
 const brokenContext=await browser.newContext({viewport:{width:1280,height:900}})
 await brokenContext.addInitScript(()=>{if(location.protocol.startsWith('http'))localStorage.setItem('flowforge.transactions','{invalid')})
 const broken=await brokenContext.newPage();await broken.goto(await isolatedOrigin())
 await broken.getByRole('heading',{name:'FlowForge · Kho dữ liệu'}).waitFor()
 await broken.getByRole('alert').waitFor();assert.equal(await broken.evaluate(()=>localStorage.getItem('flowforge.transactions')),'{invalid')
 await broken.getByLabel('Nhập bản sao hợp lệ để phục hồi').setInputFiles({name:'recovery.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(restoreDoc))})
 await broken.getByRole('dialog',{name:'Khôi phục kho dữ liệu'}).getByRole('button',{name:'Khôi phục',exact:true}).click()
 await broken.locator('.goal-panel').waitFor();assert.equal((await readDocument(broken)).data.otherGoalCash,765432)
 await brokenContext.close()
 assert.deepEqual(errors,[]);console.log('FlowForge browser smoke passed (migration, recovery, atomic concurrent writes, closed month, linked payments, forecast, responsive routes)')
}finally{await browser?.close();for(const extra of extraServers)await extra.close();await server.close()}
