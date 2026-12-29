import type {SVGProps} from 'react'
import './icons.css'

// Clear Light and Clear Dark, Liquid Glass Icons v1.0.0. The sprite stores
// the foreground shading as alpha, so each symbol follows the control's ink.
// Derived controls use the cross from first-aid, tick from verified, chevron
// and bar from terminal, dots from messages, shapes for play/stop, clock rim
// for info/warning, and the original phone and voice-memos for hangup/mic-off.
const tiles=[
  'ai','alarm','alerts','analytics','assistant','blocks','bookmarks','broadcast','browser','calendar',
  'camera','chat','check','clock','close','cloud','compose','profile','design','devices',
  'disc','documents','down','ellipsis','enterprise','external','favorites','files','filter','focus',
  'hangup','hiking','home','ideas','info','insurance','journal','layers','learn','left',
  'library','listen','lock','mail','maps','messages','mic-off','mute','news','notes',
  'notifications','pause','phone','pinned','play','plus','private','reply','right','search',
  'send','settings','shortcuts','signal','stop','studio','sunrise','sync','tables','tasks',
  'toolbox','trash','verified','vision','voice','voice-memos','warning','weather','work'
] as const
const columns=10
const rows=Math.ceil(tiles.length/columns)
type IconProps=SVGProps<SVGSVGElement>&{size?:number}

function glyph(name:typeof tiles[number]){
  const index=tiles.indexOf(name)
  const x=100*(index%columns)/(columns-1)
  const y=100*Math.floor(index/columns)/(rows-1)
  const maskPosition=x+'% '+y+'%'
  const maskSize=columns*100+'% '+rows*100+'%'
  return function GlassIcon({size=24,className='',style,...props}:IconProps){
    return <svg width={size} height={size} focusable="false" aria-hidden={props['aria-label']?undefined:true}
      className={'glass-icon '+className} data-icon={name}
      style={{maskPosition,maskSize,WebkitMaskPosition:maskPosition,WebkitMaskSize:maskSize,...style}}
      {...props}/>
  }
}

export const AlarmClock=glyph('alarm')
export const AlertCircle=glyph('warning')
export const ArrowDown=glyph('down')
export const ArrowLeft=glyph('left')
export const ArrowRight=glyph('right')
export const ArrowUp=glyph('send')
export const ArrowUpLeft=glyph('external')
export const AtSign=glyph('mail')
export const AudioLines=glyph('voice')
export const Bell=glyph('notifications')
export const BellRing=glyph('alerts')
export const Bookmark=glyph('bookmarks')
export const BriefcaseBusiness=glyph('work')
export const Building2=glyph('enterprise')
export const CalendarCheck2=glyph('calendar')
export const CalendarClock=glyph('calendar')
export const CalendarDays=glyph('calendar')
export const CalendarPlus=glyph('calendar')
export const Camera=glyph('camera')
export const ChartNoAxesColumn=glyph('analytics')
export const Check=glyph('check')
export const CheckCheck=glyph('check')
export const ChevronDown=glyph('down')
export const ChevronLeft=glyph('left')
export const ChevronRight=glyph('right')
export const CircleAlert=glyph('warning')
export const CircleCheck=glyph('verified')
export const CircleEllipsis=glyph('messages')
export const CircleHelp=glyph('learn')
export const ClipboardCheck=glyph('tasks')
export const ClipboardList=glyph('tasks')
export const Clock10=glyph('focus')
export const Clock12=glyph('clock')
export const Clock3=glyph('clock')
export const Clock5=glyph('sunrise')
export const Clock6=glyph('sunrise')
export const Clock8=glyph('clock')
export const Cloud=glyph('cloud')
export const CloudFog=glyph('cloud')
export const CloudLightning=glyph('shortcuts')
export const CloudRain=glyph('insurance')
export const CloudSun=glyph('weather')
export const Cloudy=glyph('weather')
export const Compass=glyph('browser')
export const Ear=glyph('listen')
export const Ellipsis=glyph('ellipsis')
export const Eye=glyph('vision')
export const EyeOff=glyph('private')
export const Flag=glyph('pinned')
export const Folder=glyph('files')
export const Hammer=glyph('toolbox')
export const House=glyph('home')
export const Info=glyph('info')
export const Layers=glyph('layers')
export const LayoutGrid=glyph('blocks')
export const Library=glyph('library')
export const Lightbulb=glyph('ideas')
export const List=glyph('documents')
export const ListChecks=glyph('tasks')
export const ListPlus=glyph('tasks')
export const LoaderCircle=glyph('sync')
export const LockKeyhole=glyph('lock')
export const LogOut=glyph('external')
export const Mail=glyph('mail')
export const MapPin=glyph('maps')
export const MessageCircle=glyph('messages')
export const MessageCirclePlus=glyph('compose')
export const MessagesSquare=glyph('chat')
export const Mic=glyph('voice-memos')
export const MicOff=glyph('mic-off')
export const Newspaper=glyph('news')
export const NotebookPen=glyph('journal')
export const NotebookText=glyph('notes')
export const Orbit=glyph('disc')
export const Pause=glyph('pause')
export const PenLine=glyph('design')
export const Pencil=glyph('design')
export const Phone=glyph('phone')
export const PhoneOff=glyph('hangup')
export const Play=glyph('play')
export const Plus=glyph('plus')
export const Radio=glyph('signal')
export const RefreshCw=glyph('sync')
export const Repeat2=glyph('sync')
export const RotateCcw=glyph('reply')
export const RotateCw=glyph('sync')
export const Search=glyph('search')
export const Settings=glyph('settings')
export const Settings2=glyph('studio')
export const SlidersHorizontal=glyph('filter')
export const Smartphone=glyph('devices')
export const Smile=glyph('assistant')
export const Snowflake=glyph('hiking')
export const Sparkle=glyph('ai')
export const Sparkles=glyph('ai')
export const Square=glyph('stop')
export const SquareCheck=glyph('tasks')
export const Star=glyph('favorites')
export const Table2=glyph('tables')
export const Trash2=glyph('trash')
export const UserRound=glyph('profile')
export const Volume2=glyph('broadcast')
export const VolumeX=glyph('mute')
export const Wifi=glyph('signal')
export const X=glyph('close')
