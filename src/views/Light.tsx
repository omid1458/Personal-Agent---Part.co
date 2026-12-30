import {Brand,Sigil} from '../EntryParts'
import {Crew,Field,Mobile,OtherMethods,ScanButton,Signal,Wave,type Flow} from './Methods'
import {GlassFace} from './Scan'

export function Peek(flow:Flow){
  const {entry,still}=flow
  return <div className="intro peek-page">
    <Crew {...flow}/>
    <div className="block">
      <h1 tabIndex={-1}>سلام، خوش آمدید!</h1>
      <Field entry={entry} still={still} method="mobile"/>
      <OtherMethods entry={entry}/>
    </div>
  </div>
}

export function Prism(flow:Flow){
  const {entry}=flow
  return <div className="intro prism-page">
    <div className="halo" aria-hidden="true"/>
    <div className="returning block">
      <h1>آرمان، خوش برگشتی</h1>
      <p dir="ltr">ar•••@atlas.co</p>
    </div>
    <button className="face-open prism-primary" onClick={()=>entry.open('face')}>
      <GlassFace/>
      <strong>ورود با <bdi>Face ID</bdi></strong>
      <span>اسکن نمایشی</span>
    </button>
    <div className="block">
      <Mobile {...flow}/>
      <OtherMethods entry={entry} face={false}/>
    </div>
  </div>
}

export function Current(flow:Flow){
  const {entry,still}=flow
  return <div className="intro current-page">
    <Wave {...flow}/>
    <div className="block">
      <Sigil size={70}/>
      <h1 tabIndex={-1}>ورود به آوا</h1>
      <Field entry={entry} method="work" still={still}/>
      <div className="or">یا</div>
      <Mobile {...flow}/>
      <ScanButton entry={entry}/>
    </div>
  </div>
}

export function Badge(flow:Flow){
  const {entry}=flow
  return <div className="intro badge-page">
    <div className="hanging">
      <span className="ribbon" aria-hidden="true"><i/></span>
      <article className="badge-card">
        <span className="clasp" aria-hidden="true"/>
        <div className="badge-header" dir="ltr"><Brand mark={false}/><Sigil size={30}/></div>
        <span className="portrait-photo" aria-hidden="true"/>
        <h1>آرمان نوری</h1>
        <p>فضای کاری اطلس</p>
        <div className="badge-band"><span>مدیر محصول</span><Signal count={32}/></div>
      </article>
    </div>
    <div className="block">
      <button type="button" className="quick-login face-open" onClick={()=>entry.open('face')}>
        <span className="fingerprint"><GlassFace/></span>ورود با چهره
      </button>
      <Mobile {...flow}/>
      <OtherMethods entry={entry} face={false}/>
    </div>
  </div>
}
