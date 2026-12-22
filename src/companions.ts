import {useState}  from 'react'

export const colors = [
  {label:'نارنگی', ink:'#ff8039', tip:'#ffd264', paper:'#fff4dc'},
  {label:'آبی', ink:'#3772eb', tip:'#73ebff', paper:'#e4f1ff'},
  {label:'یاسی', ink:'#8856dd', tip:'#fbbcff', paper:'#f5eaff'},
  {label:'پسته‌ای', ink:'#4ac385', tip:'#e3fb75', paper:'#ebfae4'},
  {label:'مرجانی', ink:'#fa4364', tip:'#ffb494', paper:'#fff0eb'},
  {label:'نقره‌ای', ink:'#7a8396', tip:'#f7f7fc', paper:'#eeeff4'},
]
export const styles = ['پشمالو','کمیک','انیمه','جنتلمن','خمیری']
export const outfits = ['بدون لباس','مخمل یشمی','کت سرمه‌ای','بافت شتری']
export const looks = ['گرد','ابری','بالشی','گلبرگی','چهارگوش','الماسی']
export const extras = ['بدون وسیله','عینک','هدفون','کلاه','پاپیون مو','گل سر','کلاه شاپو','تک‌عینک']
export const tempers = ['آرام','کنجکاو','شاد','جدی','عاشق','شیطون','شگفت‌زده']
export type Look={color:number,shape:number,prop:number,mood:number,style:number,outfit?:number}
// An explicit choice (including bare) survives all style changes. Old
// profiles keep the suit that came with their original Gentleman finish.
export function outfitIndex({style,outfit}:Look) {
  if(outfit===undefined)return style===3?1:0
  return Number.isInteger(outfit)&&outfit>=0&&outfit<outfits.length?outfit:0
}
export type Pal=Look & {name:string,role:string}
export const initialPals:Pal[]=[
  {name:'رها',role:'هماهنگی جلسه‌ها',color:4,shape:0,prop:1,mood:1,style:0},
  {name:'نوا',role:'ثبت و دسته‌بندی یادداشت‌ها',color:1,shape:1,prop:2,mood:1,style:0},
  {name:'آرین',role:'پیگیری کارهای تیم',color:3,shape:2,prop:3,mood:3,style:0},
  {name:'ویرا',role:'آماده‌سازی گزارش روزانه',color:2,shape:3,prop:0,mood:2,style:0}
]

export function useCompanions(defaultIndex:number){
  const [pals,setPals]=useState(initialPals)
  const [index,setIndex]=useState(defaultIndex)
  const [draft,setDraft]=useState<Pal|null>(null)
  const current=pals[index]
  function change(step:number){
    setDraft(null)
    setIndex(value=>(value+step+pals.length)%pals.length)
  }
  function save(slot:number,profile:Pal){
    setPals(previous=>previous.map((pal,i)=>i===slot?profile:pal))
  }
  function commit(name=draft?.name.trim()){
    if(!draft||!name)return
    save(index,{...draft,name})
    setDraft(null)
  }
  return {
    index,current,pals,draft,change,commit,save,
    select:(i:number)=>{setIndex(i);setDraft(null)},
    start:()=>setDraft(current), cancel:()=>setDraft(null),
    update:(patch:Partial<Pal>)=>setDraft(value=>value?{...value,...patch}:null),
    reset:()=>setDraft(initialPals[index])
  }
}
export type Companions=ReturnType<typeof useCompanions>
