import test from 'node:test'
import assert from 'node:assert/strict'
import {identity,newKey,invite,introduction,pair,packet} from '../link.mjs'
test('one invite transfers a public card but cannot read paired traffic',()=>{
  const a=identity(newKey()),b=identity(newKey())
  const code=invite(a), host=introduction(code),guest=introduction(code)
  assert.equal(guest.card,a.card)
  const wire=guest.link.seal(packet('note',b.card))
  const returned=host.link.open(wire).text
  assert.equal(returned,b.card)
  assert.equal(pair(a,returned).fingerprint,pair(b,guest.card).fingerprint)
  assert.equal(host.link.open(pair(a,b.card).seal(packet('note','secret'))),undefined)
  assert.equal(introduction(invite(a)).link.open(wire),undefined)
  assert.throws(()=>introduction(code,Date.now()+601000))
  assert.throws(()=>introduction('file:///not-an-invitation'))
})
