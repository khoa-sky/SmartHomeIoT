// Injected by Playwright on loopback only, never imported by application code.
import React from 'react'
import {createRoot} from 'react-dom/client'
import App from '../src/App'
import '../src/index.css'

const device = { id: 'fixture-001', name: 'SoraHome-ABCD', authorized: true, linked: true, keyVerified: true, version: 1 }
let networks = [
  { id: 'n1', ssid: 'Home-Test', rssi: -53, verified: true },
  { id: 'n2', ssid: 'Garden', verified: true },
]
let activeId = 'n1'
let seq = 2
const trials = new Map()
const report = window.testNetwork = { count: 0, fault: '', lookups: 0 }
const reply = (requestId, data) => ({ requestId, deviceId: device.id, version: 1, ok: true, data })
const transport = {
  device,
  async send({requestId, operation, data}) {
    const done = value => reply(requestId, value)
    if (operation === 'wifi.list') return done({ networks, activeId, updatedAt: '2026-12-25T04:00:00Z' })
    if (operation === 'wifi.scan') return done({scanId: requestId})
    if (operation === 'wifi.scan.result') return done({networks:[{ssid: 'Wi-Fi nhà'}]})
    report.count++
    if (operation === 'wifi.reorder') {
      networks = data.ids.map(id => networks.find(n => n.id === id))
      return done({ state: 'SAVED' })
    }
    if (operation === 'wifi.delete') {
      if (data.networkId === activeId || networks.length <= 1) throw Error('LOCAL_ONLY')
      networks = networks.filter(n => n.id !== data.networkId)
      return done({state: 'REMOVED'})
    }
    if (operation !== 'wifi.save' && operation !== 'wifi.test') throw Error('INVALID_REQUEST')
    const known = networks.find(n => n.id === data.networkId || n.ssid === data.ssid)
    const profile = known || { id: 'n' + (++seq), ssid: data.ssid }
    if (data.verifyNow === false) {
      networks = [...networks, { ...profile, verified: false }]
      return done({state: 'UNVERIFIED'})
    }
    trials.set(requestId, { profile, fault: report.fault, checks: 0 })
    if (report.fault === 'lost') throw Error('UNKNOWN')
    return done({state: 'CONNECTING'})
  },
  async status(requestId) {
    report.lookups++
    const trial = trials.get(requestId)
    if (!trial) throw Error('UNKNOWN')
    if (++trial.checks === 1) return reply(requestId, {state: 'RECONNECTING'})
    if (trial.fault === 'bad') return reply(requestId, {state: 'ROLLED_BACK', reason: 'WIFI_AUTH_FAILED'})
    activeId = trial.profile.id
    networks = [{ ...trial.profile, verified: true }, ...networks.filter(n => n.id !== activeId)]
    return reply(requestId, {state: 'ONLINE', networkId: activeId})
  },
}
createRoot(document.getElementById('root')).render(<App networkTransport={transport}/>)
