// The bundled presets use the same Persian recordings with a different timbre
// and tempo. Installed voices can also read personal and calendar responses.
export const tones={
  ava:{title:'آوا',detail:'طبیعی و متعادل',rate:1,pitch:1},
  calm:{title:'آرام',detail:'بم‌تر و آهسته‌تر',rate:.9,pitch:.86},
  bright:{title:'سرزنده',detail:'روشن‌تر و سریع‌تر',rate:1.09,pitch:1.14}
}
export type Tone=keyof typeof tones
export type VoiceId=Tone|`local:${string}`

export function voiceSetting(value:unknown):VoiceId|undefined{
  if(typeof value!=='string')return
  if(Object.hasOwn(tones,value)||/^local:.{1,512}$/.test(value))return value as VoiceId
}

export function voiceKey(voice:SpeechSynthesisVoice):VoiceId{
  return 'local:'+(voice.voiceURI||voice.name) as VoiceId
}

export function persianVoices():SpeechSynthesisVoice[]{
  try{
    const voices=window.speechSynthesis?.getVoices()??[]
    const local=voices.filter(voice=>voice.localService&&/^fa([-_]|$)/i.test(voice.lang))
    return [...new Map(local.map(voice=>[voiceKey(voice),voice])).values()]
  }catch{return []}
}

export function voiceTitle(id:VoiceId,voices:SpeechSynthesisVoice[]){
  return tones[id as Tone]?.title??voices.find(voice=>voiceKey(voice)===id)?.name
}
