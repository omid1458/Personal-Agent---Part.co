import {displayName,nameIssue} from '../duo/names.ts'

export type Account={
  nickname:string
  username:string
  role:string
  photo?:string
}

export function accountIssue(value:Account){
  const name=nameIssue(value.nickname)
  if(name)return {field:'nickname',message:name}
  if(value.username&&!/^[\p{L}\p{N}][\p{L}\p{N}_.-]{0,31}$/u.test(value.username.trim())){
    return {field:'username',message:'با حرف یا عدد شروع کن. فقط حرف، عدد، نقطه، خط تیره و زیرخط مجاز است.'}
  }
  if(value.role.length>64)return {field:'role',message:'سمت شغلی را در ۶۴ نویسه بنویس.'}
}

export function restoreAccount(nickname:string,value?:Partial<Account>):Account{
  const username=typeof value?.username==='string'?value.username.trim():''
  const role=typeof value?.role==='string'?displayName(value.role).slice(0,64):''
  const result:Account={nickname,username,role}
  if(accountIssue(result))result.username=''
  const photo=value?.photo
  if(typeof photo==='string'&&photo.length<250000&&/^data:image\/jpeg;base64,[a-z0-9+/]+=*$/i.test(photo)){
    result.photo=photo
  }
  return result
}
