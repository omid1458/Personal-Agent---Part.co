import type {Precipitation} from '../atmosphere/precipitation'
import type {Climate} from './climate'
import type { Pal } from '../companions'
import type { Camera, Scene } from 'three'
import type {Expression} from './expression'

export type Frame = {
  // Seconds within the playback loop.
  time: number
  pal?: Pal
  pals?: readonly Pal[]
  selected?: number
  dt: number
  gazeX: number
  gazeY: number
  brushX:number
  brushY:number
  speed:number
  brush:number
  happyAge:number
  expression?:Expression
  expressionAge?:number
  speechPaused?:boolean
  climate?:Climate
  precipitation?:Precipitation
  partner?:number
  x: number
  y: number
  pressure: number
  focus: number
  aspect: number
  still: boolean
}

export type Artwork = {
  scene: Scene
  camera: Camera
  draw: (frame:Frame) => void
  release?: () => void
}

export const loopSeconds = 8
export const cycle = Math.PI * 2 / loopSeconds
