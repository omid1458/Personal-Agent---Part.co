import {styles,looks,colors,tempers,extras,outfits,type Pal} from '../companions'
import type {AgentOptions} from '../conversation/workspace'
import {voiceSetting,type VoiceId} from '../conversation/voices'
import {displayName,nameIssue} from './names'
import {restoreAccount,type Account} from '../conversation/account'
import type {Variant} from './useSetup'

type Agent={profile:Pal,original:Pal}
export type WorkspaceSession=Account & {
  calendarOwner:string
  mainAgent:number
  agents:Agent[]
  preferences:Record<number,AgentOptions>
  defaultVoice?:VoiceId
  active:number
}

function key(variant:Variant){return 'ava.preview.session.'+variant}
const storedVariants=new Set<Variant>()

function validPal(pal:Pal){
  if(!pal||typeof pal.name!=='string'||!displayName(pal.name)||typeof pal.role!=='string')return false
  const indices=[pal.style,pal.shape,pal.color,pal.mood,pal.prop,pal.outfit??0]
  const choices=[styles,looks,colors,tempers,extras,outfits]
  return indices.every((value,i)=>Number.isInteger(value)&&value>=0&&value<choices[i].length)
}

// The editable public handle is independent of the organizational login.
// Keep the initial calendar key even when the display name changes.
export function readSession(variant:Variant):WorkspaceSession|undefined{
  try{
    const source=sessionStorage.getItem(key(variant))
    if(!source)return
    storedVariants.add(variant)
    const saved:WorkspaceSession=JSON.parse(source)
    if(!saved||typeof saved.nickname!=='string'||nameIssue(saved.nickname))return
    if(!Array.isArray(saved.agents)||!saved.agents.every(a=>a&&validPal(a.profile)&&validPal(a.original)))return
    const validIndex=(id:number)=>Number.isInteger(id)&&id>=0&&id<saved.agents.length
    const active=validIndex(saved.active)?saved.active:0
    const mainAgent=validIndex(saved.mainAgent)?saved.mainAgent:0
    const calendarOwner=typeof saved.calendarOwner==='string'&&!nameIssue(saved.calendarOwner)
      ?saved.calendarOwner:saved.nickname
    const preferences:Record<number,AgentOptions>={}
    for(const [key,options] of Object.entries(saved.preferences??{})){
      const index=Number(key)
      if(!validIndex(index)||String(index)!==key||!options)continue
      const {brief,followUp,notify}=options
      if([brief,followUp,notify].every(flag=>typeof flag==='boolean')){
        preferences[index]={brief,followUp,notify,voiceId:voiceSetting(options.voiceId)}
      }
    }
    return {...restoreAccount(saved.nickname,saved),calendarOwner,mainAgent,active,
      agents:saved.agents,preferences,defaultVoice:voiceSetting(saved.defaultVoice)}
  }catch{return}
}

export function saveSession(variant:Variant,session:WorkspaceSession){
  try{
    sessionStorage.setItem(key(variant),JSON.stringify(session))
    storedVariants.add(variant)
    return true
  }catch{return false}
}

export function clearSession(variant:Variant){
  try{
    sessionStorage.removeItem(key(variant))
    storedVariants.delete(variant)
    return true
  }catch{
    // Storage can be revoked during a session, after a profile was saved.
    // An entirely in-memory workspace can still be closed.
    try{return sessionStorage.getItem(key(variant))===null}
    catch{return !storedVariants.has(variant)}
  }
}
