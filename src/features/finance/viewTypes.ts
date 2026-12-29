import type {Dispatch,SetStateAction} from 'react'
import type {Transaction} from '../../types/transaction'
import type {Bill,BudgetLine,FinancePlan,GoldPurchase,WeddingLine,forecast} from './model'
import type {budgetReport,debtReport} from './overview'
import type {liquidityForecast} from './liquidity'
import type {RecordRequest} from './RecordActual'
import type {FinanceTab} from './labels'
type Forecast=ReturnType<typeof forecast>
export interface FinanceViewModel {
 p:FinancePlan; f:Forecast|null; timing:ReturnType<typeof liquidityForecast>|null
 debt:ReturnType<typeof debtReport>; outstanding:Bill[]; actual:{income:number;expense:number;balance:number}; actualRows:Transaction[]; report:ReturnType<typeof budgetReport>; month:string;cardMinWarning:boolean;onNavigate:(tab:FinanceTab)=>void
 set:<K extends keyof FinancePlan>(key:K,value:FinancePlan[K])=>void;setPlan:(update:FinancePlan|null|((old:FinancePlan|null)=>FinancePlan|null))=>void;setNotice:Dispatch<SetStateAction<string>>
 updateBudget:(id:string,patch:Partial<BudgetLine>)=>void;spendByName:(name:string)=>number
 cardRecorded:number;dirty:boolean;saving:boolean;setRecord:Dispatch<SetStateAction<RecordRequest|null>>
 billFilter:'open'|'all'|'paid';setBillFilter:Dispatch<SetStateAction<'open'|'all'|'paid'>>;billSearch:string;setBillSearch:Dispatch<SetStateAction<string>>;lenderFilter:string;setLenderFilter:Dispatch<SetStateAction<string>>
 billRows:Bill[];billStatus:Map<string,Bill>;linked:(id:string)=>number;updateBill:(id:string,patch:Partial<Bill>)=>void
 range:number;setRange:Dispatch<SetStateAction<number>>;monthRow:Forecast['rows'][number]|undefined;setFocusedMonth:Dispatch<SetStateAction<string>>
 purchases:GoldPurchase[];updateGold:(id:string,patch:Partial<GoldPurchase>)=>void;all:Transaction[];weddingLinked:(id:string)=>number;updateWedding:(id:string,patch:Partial<WeddingLine>)=>void
}
