import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { blankPlan, forecast } from '../src/features/finance/model.ts'

const plan={...blankPlan('2027-01-01'),salary:9_000_000,bonus:2_000_000,bonusMonth:'2027-01',weddingDate:'2027-08-01',buffer:500_000,
 cardName:'Thẻ mẫu',cardBalance:5_000_000,cardApr:30,goldPrice:1_000_000,goldUnits:3,
 budgets:[{id:'b1',name:'Điện',group:'fixed',cap:500_000,previous:600_000},{id:'b2',name:'Ăn uống',group:'flexible',cap:1_500_000,previous:null}],
 bills:[{id:'d1',lender:'Ví mẫu',due:'2027-01-10',amount:1_000_000,paid:false},{id:'d2',lender:'Ví mẫu',due:'2027-02-10',amount:500_000,paid:false},{id:'d3',lender:'Khoản khác',due:'2027-03-10',amount:200_000,paid:false}],
 wedding:[{id:'w1',name:'Trang trí',original:5_000_000,alternative:4_000_000,actual:null}]}
const routes=[['#/','Tổng quan tài chính'],['#/chi-phi','Ngân sách chi phí'],['#/no','Nợ & khoản vay'],['#/du-bao','Dự báo dòng tiền'],['#/cuoi-vang','Cưới & vàng'],['#/du-lieu','Dữ liệu & sao lưu'],['#/giao-dich','Giao dịch'],['#/dong-tien','Dòng tiền thực tế'],['#/thong-ke','Thống kê'],['#/ke-hoach','Định kỳ & hạn mức'],['#/muc-tieu','Mục tiêu khác']]
const server=await createServer({server:{host:'127.0.0.1',port:0},root:process.cwd()})
let browser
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
 await go(...routes[5]);const prior=await page.evaluate(()=>localStorage.getItem('flowforge.finance.v1'))
 await page.locator('main input[type=file]').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"version":1}')})
 await page.getByText('File không hợp lệ',{exact:false}).waitFor()
 assert.equal(await page.evaluate(()=>localStorage.getItem('flowforge.finance.v1')),prior)
 const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'Tải kế hoạch JSON',exact:true}).click()
 const download=await downloadPromise;assert.equal(JSON.parse(readFileSync(await download.path(),'utf8')).bills[0].paidAmount,250000)
 for(const width of [1920,1440,1024,768,390,320]){
   await page.setViewportSize({width,height:900})
   for(const [hash,title] of routes){await go(hash,title);await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));const s=await page.evaluate(()=>({w:document.documentElement.scrollWidth,v:innerWidth}));assert.ok(s.w<=s.v+1,`Unexpected body overflow ${hash} ${width}: ${s.w}`)}
   console.log('All 11 pages fit viewport',width)
 }
 await page.setViewportSize({width:390,height:844});await go(...routes[0])
 await page.getByRole('combobox',{name:'Đi tới trang'}).selectOption('#/chi-phi')
 await page.getByRole('heading',{level:1,name:'Ngân sách chi phí',exact:true}).waitFor()
 assert.equal(await page.locator('.budget-table tbody tr').first().evaluate(e=>getComputedStyle(e).display),'grid')
 await page.emulateMedia({colorScheme:'dark'});await go(...routes[0]);assert.ok(await page.locator('.goal-panel').isVisible())
 assert.deepEqual(errors,[]);console.log('FlowForge browser smoke passed (import, draft, payment, filtering, transaction, export, responsiveness)')
}finally{await browser?.close();await server.close()}
