import test from 'node:test'
import assert from 'node:assert/strict'
import {catalogIndex,parseList,parseCollection,compare,inventory,massEntry} from './decklist.js'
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

test('collection imports combine repeats and keep alternate printings separate',()=>{
 const result=parseCollection('2x Ahri, Alluring\nOGN-066 x2\n3 Ahri - Alluring (OGN) 066a\n1 OGN-066a-298',cards)
 assert.deepEqual(result.errors,[])
 assert.deepEqual(result.rows,[{options:[cards[0]],qty:4},{options:[cards[1]],qty:4}])
})
test('collection imports flag invalid quantities and mismatched codes',()=>{
 const {errors}=parseCollection('0 Ahri - Alluring\nUnknown\n2 Ahri - Alluring OGN-777\nYasuo OGN-066',cards)
 assert.equal(errors.length,4)
})

import {readFileSync} from 'node:fs'
const catalog = JSON.parse(readFileSync(new URL('./cards.json',import.meta.url)))

test('X in Xin Zhao is preserved with or without a quantity marker',()=>{
 const text='3 Xin Zhao, Vigilant\n2x Xin Zhao - Vigilant\n1 x Xin Zhao, Vigilant'
 const result=parseCollection(text,catalog)
 assert.deepEqual(result.errors,[])
 assert.equal(result.rows[0].options[0].code,'sfd-176-221')
 assert.equal(result.rows[0].qty,6)
 assert.deepEqual(Object.values(parseList(text,catalogIndex(catalog)).target),[6])
})

test('tokens, Radiance cards and full legend names resolve to catalog entries',()=>{
 const result=parseCollection('Buff\nBird\nAmateur Demolitionist\nEkko, Boy Who Shattered Time',catalog)
 assert.deepEqual(result.errors,[])
 assert.deepEqual(result.rows.map(row=>row.options[0].code),['unl-t04','unl-t02','rad-001-167','rad-139-167'])
})

test('shared demand uses each owned copy once and updates after edits',()=>{
 const db={owned:{a:2,b:5},decks:[{cards:{a:2}},{cards:{a:1,c:3}}]}
 assert.deepEqual(inventory(db),{assigned:2,demand:{a:3,c:3},missing:{a:1,c:3}})
 db.owned.c=3
 db.decks.shift()
 assert.deepEqual(inventory(db).missing,{})
 assert.equal(inventory(db).assigned,4)
})

test('imports include unavailable copies without negative availability',()=>{
 const db={owned:{a:1,b:1},decks:[{cards:{a:3}}]}
 const {planned,rows}=compare({a:3},db,index,byId)
 assert.deepEqual(planned,{b:1,a:2})
 assert.equal(rows[0].available,1)
 const current={cards:planned}
 db.decks.push(current)
 assert.deepEqual(inventory(db).missing,{a:4})
 assert.deepEqual(compare({a:3},db,index,byId,current).planned,{})
 assert.deepEqual(compare({a:3},{owned:{},decks:[]},index,byId).planned,{a:3})
})
test('Mass Entry exports net shortages across decks and keeps variants separate',()=>{
 const {missing}=inventory({owned:{a:1},decks:[{cards:{a:2}},{cards:{a:1,b:1}}]})
 const {text,links}=massEntry(missing,byId)
 assert.equal(text,'2 Ahri, Alluring [OGN]\n1 Ahri, Alluring (Alternate Art) [OGN]')
 assert.equal(links.length,1)
 assert.equal(new URL(links[0]).searchParams.get('c'),text.replace('\n','||'))
})
test('long Mass Entry lists split at card boundaries without losing special characters',()=>{
 const catalog=new Map(Array.from({length:100},(_,i)=>[String(i),{name:'A & B #'+i,code:'ogs-001-024'}]))
 const {text,links}=massEntry(Object.fromEntries([...catalog.keys()].map(id=>[id,1])),catalog)
 assert.ok(links.length>1 && links.every(url=>url.length<=1800))
 assert.equal(links.flatMap(url=>new URL(url).searchParams.get('c').split('||')).join('\n'),text)
})
