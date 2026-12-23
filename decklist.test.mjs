import test from 'node:test'
import assert from 'node:assert/strict'
import {catalogIndex,parseList,compare} from './decklist.js'
const cards=[
 {id:'a',name:'Ahri - Alluring',code:'ogn-066-298'},
 {id:'b',name:'Ahri - Alluring (Alternate Art)',code:'ogn-066a-298'}
]
const index=catalogIndex(cards)
const byId=new Map(cards.map(c=>[c.id,c]))
test('merge aliases and flag unknown lines',()=>{
 const {target,errors}=parseList('Main Deck\n2x Ahri, Alluring\n1 OGN-066\nAhri - Alluring (OGN) 066 x2\nunknown',index)
 assert.deepEqual(target,{a:5})
 assert.equal(errors.length,1)
})
test('assign free printings once and retain the shortfall',()=>{
 const db={owned:{a:2,b:1},decks:[{name:'Other',cards:{a:2}}]}
 const target={a:4}
 const {rows,additions}=compare(target,db,index,byId)
 assert.deepEqual(additions,{b:1})
 assert.equal(rows[0].busy,2)
 assert.equal(rows[0].missing,1)
 const current={name:'New',cards:additions}
 db.decks.push(current)
 assert.deepEqual(compare(target,db,index,byId,current).additions,{})
 db.decks[0].cards.a--
 assert.deepEqual(compare(target,db,index,byId,current).additions,{a:1})
})
