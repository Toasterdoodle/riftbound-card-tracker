const base = name => name.replace(/\s*\((Alternate Art|Launch Exclusive|Overnumbered|Signature|Metal|Starter|Ultimate)\)$/i, '')
const normalize = name => name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '')

export function catalogIndex(cards) {
  const lookup = new Map(), groups = new Map()
  for (const c of cards) {
    const key = normalize(base(c.name))
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(c)
    for (const alias of [c.name, base(c.name), c.code, c.code.split('-').slice(0,2).join('-')]) {
      lookup.set(normalize(alias), key)
    }
  }
  for (const group of groups.values()) group.sort((a,b)=>a.name.length-b.name.length)
  return {lookup, groups}
}

export function parseList(text, {lookup, groups}) {
  const target = {}, errors = []
  text.split(/\r?\n/).forEach((raw,i)=>{
    let line = raw.replace(/\/\/.*$/, '').trim()
    if (!line || /^#/.test(line) || /^\[?(legends?|champions?|chosen champion|main(?:\s*deck)?|deck|battlefields?|runes?|rune deck|side(?:board)?|units?|spells?|gear)\]?(?:\s*\(\d+\))?:?$/i.test(line)) return
    const prefix = line.match(/^(\d+)\s*(?:[x×]\s*|\s+)/i)
    const suffix = !prefix && line.match(/\s+[x×](\d+)$/i)
    const qty = Number(prefix?.[1] ?? suffix?.[1] ?? 1)
    line = line.slice(prefix?.[0].length || 0, suffix ? suffix.index : undefined).trim()
    const name = line.replace(/\s+(?:[([][a-z]{2,4}[)\]]\s*#?\d*[a-z*]*|[([]?[a-z]{2,4}-\d+[a-z*]*(?:-\d+)?[)\]]?)$/i,'')
    const group = groups.get(lookup.get(normalize(line)) ?? lookup.get(normalize(name)))
    if (!group || !Number.isSafeInteger(qty) || qty<1 || qty>9999 || /^-\d/.test(line)) {
      errors.push('Line '+(i+1)+' · '+raw)
      return
    }
    const id = group[0].id
    target[id] = (target[id] || 0) + qty
  })
  return {target, errors}
}

export function compare(target, db, index, byId, current) {
  const additions = {}
  const rows = Object.entries(target).map(([id,qty])=>{
    const name = base(byId.get(id).name)
    const group = index.groups.get(normalize(name))
    const count = deck => group.reduce((n,c)=>n+(deck.cards[c.id]||0),0)
    const assigned = Math.min(qty,current ? count(current) : 0)
    let remaining = qty-assigned
    for (const c of group) {
      const free = (db.owned[c.id]||0)-db.decks.reduce((n,d)=>n+(d.cards[c.id]||0),0)
      const take = Math.min(remaining,free)
      if (take>0) additions[c.id]=take
      remaining-=take
    }
    const sources = db.decks.filter(d=>d!==current && count(d)).map(d=>({name:d.name,n:count(d)}))
    const busy = Math.min(remaining,sources.reduce((n,s)=>n+s.n,0))
    return {name,qty,assigned,available:qty-assigned-remaining,busy,missing:remaining-busy,sources}
  })
  return {rows,additions}
}
