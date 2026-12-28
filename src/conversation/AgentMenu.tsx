import {useState} from 'react'
import {Check,MessageCirclePlus,Settings2,Star,Trash2} from 'lucide-react'
import {Layer} from './Layer'
import {Poster} from '../art/Poster'
import type {Pal} from '../companions'

type Props={
  pal:Pal
  main:boolean
  still:boolean
  close:()=>void
  edit:()=>void
  select:()=>void
  remove:()=>void
  start:()=>void
}

export function AgentMenu({pal,main,still,close,edit,select,remove,start}:Props){
  const [confirm,setConfirm]=useState(false)

  if(confirm)return <Layer key="delete" title="حذف دستیار" className="remove-agent" still={still} close={close}>
    <p>«<bdi>{pal.name}</bdi>» و همهٔ گفت‌وگوها، یادداشت‌ها و پیام‌های ذخیره‌شده‌اش حذف می‌شوند. کارها و رویدادهای تقویم می‌مانند.</p>
    <div className="choice-actions">
      <button type="button" className="cancel-delete" data-initial-focus onClick={close}>انصراف</button>
      <button type="button" className="danger confirm-delete" onClick={remove}>حذف دستیار</button>
    </div>
  </Layer>

  return <Layer title="مدیریت دستیار" className="agent-menu" still={still} close={close}>
    <div className="menu-identity">
      <span className="list-portrait"><Poster look={pal}/></span>
      <strong><bdi>{pal.name}</bdi></strong>
      {pal.role&&<span><bdi>{pal.role}</bdi></span>}
    </div>
    <div className="menu-options">
      {main?<div className="current-main"><Star size={20} fill="currentColor"/>دستیار اصلی<Check size={18}/></div>:
        <button type="button" className="make-main" onClick={select}><Star size={20}/>انتخاب به‌عنوان دستیار اصلی</button>}
      <button type="button" className="edit-agent" onClick={edit}><Settings2 size={20}/>تنظیمات دستیار</button>
      <button type="button" onClick={start}><MessageCirclePlus size={20}/>گفت‌وگوی تازه</button>
    </div>
    <button type="button" className="danger delete-agent" onClick={()=>setConfirm(true)}>
      <Trash2 size={19}/>حذف دستیار
    </button>
  </Layer>
}
