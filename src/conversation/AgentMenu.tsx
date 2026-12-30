import {WarningIcon} from '../WarningIcon'
import {useId,useState} from 'react'
import {Check,MessageCirclePlus,Pencil,Settings2,Star,Trash2} from '../icons'
import {displayName} from '../duo/names'
import {textDirection} from '../duo/direction'
import {Layer} from './Layer'
import {Poster} from '../art/Poster'
import type {Pal} from '../companions'

type Props={
  pal:Pal
  main:boolean
  still:boolean
  close:()=>void
  edit:()=>void
  rename:(name:string)=>void
  select:()=>void
  remove:()=>void
  start:()=>void
}

export function AgentMenu({pal,main,still,close,edit,rename,select,remove,start}:Props){
  const [view,setView]=useState<'menu'|'rename'|'delete'>('menu')
  const [name,setName]=useState(pal.name)
  const field=useId()
  const clean=displayName(name)
  const unchanged=!clean||clean===pal.name

  if(view==='rename')return <Layer key="rename" title="تغییر نام دستیار" className="rename-agent" still={still} close={close}>
    <form onSubmit={event=>{
      event.preventDefault()
      if(!unchanged)rename(clean)
    }}>
      <div className="account-fields">
        <div>
          <label htmlFor={field}>نام دستیار</label>
          <input id={field} dir={textDirection(name)} name="agent-name" autoComplete="off" maxLength={18}
            data-initial-focus required value={name} onFocus={event=>event.currentTarget.select()}
            onChange={event=>setName(event.target.value)} aria-invalid={!clean} />
        </div>
      </div>
      {!clean&&<p role="alert" className="issue"><WarningIcon/>نام دستیار را وارد کن.</p>}
      <div className="choice-actions">
        <button type="button" onClick={close}>انصراف</button>
        <button type="submit" className="save-rename" disabled={unchanged}>ذخیره</button>
      </div>
    </form>
  </Layer>

  if(view==='delete')return <Layer key="delete" title="حذف دستیار" className="remove-agent" still={still} close={close}>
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
      <button type="button" className="change-name" onClick={()=>setView('rename')}><Pencil size={20}/>تغییر نام</button>
      <button type="button" className="edit-agent" onClick={edit}><Settings2 size={20}/>تنظیمات دستیار</button>
      <button type="button" onClick={start}><MessageCirclePlus size={20}/>گفت‌وگوی تازه</button>
    </div>
    <button type="button" className="danger delete-agent" onClick={()=>setView('delete')}>
      <Trash2 size={19}/>حذف دستیار
    </button>
  </Layer>
}
