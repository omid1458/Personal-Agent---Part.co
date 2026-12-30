import {createContext} from 'react'
import type {Period,Sky} from '../atmosphere/conditions'

export type Climate={
  wet:boolean
  cold:boolean
  sunny:boolean
  dark:boolean
}

export const calm:Climate={wet:false,cold:false,sunny:false,dark:false}
export const ClimateContext=createContext(calm)

export function climateAt(period:Period,sky?:Sky,temperature?:number):Climate{
  const cold=sky==='snow'||(temperature!==undefined&&temperature<=5)
  return {
    cold,
    wet:sky==='rain'||sky==='storm',
    dark:period==='night'||period==='dusk',
    sunny:!cold&&(sky==='clear'||sky==='partly')&&
      (period==='morning'||period==='noon'||period==='afternoon')
  }
}
