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

function readLines(text, resolve) {
  const errors = []
  text.split(/\r?\n/).forEach((raw,i)=>{
    let line = raw.replace(/\/\/.*$/, '').trim()
    if (!line || /^#/.test(line) || /^\[?(legends?|champions?|chosen champion|main(?:\s*deck)?|deck|battlefields?|runes?|rune deck|side(?:board)?|units?|spells?|gear)\]?(?:\s*\(\d+\))?:?$/i.test(line)) return
    const prefix = line.match(/^(\d+)(?:[x×]\s*|\s+[x×]\s+|\s+)/i)
    const suffix = !prefix && line.match(/\s+[x×](\d+)$/i)
    const qty = Number(prefix?.[1] ?? suffix?.[1] ?? 1)
    line = line.slice(prefix?.[0].length || 0, suffix ? suffix.index : undefined).trim()
    if (!Number.isSafeInteger(qty) || qty<1 || qty>9999 || /^-\d/.test(line) || !resolve(line,qty)) {
      errors.push('Line '+(i+1)+' · '+raw)
    }
  })
  return errors
}

export function parseList(text, {lookup, groups}) {
  const target = {}
  const errors = readLines(text, (line,qty)=>{
    const name = line.replace(/\s+(?:[([][a-z]{2,4}[)\]]\s*#?\d*[a-z*]*|[([]?[a-z]{2,4}-\d+[a-z*]*(?:-\d+)?[)\]]?)$/i,'')
    const group = groups.get(lookup.get(normalize(line)) ?? lookup.get(normalize(name)))
    if (!group) return false
    const id = group[0].id
    target[id] = (target[id] || 0) + qty
    return true
  })
  return {target, errors}
}

export function inventory({owned,decks}) {
  const demand = {}, missing = {}
  let assigned = 0
  for (const deck of decks) {
    for (const [id,n] of Object.entries(deck.cards)) demand[id]=(demand[id]||0)+n
  }
  for (const [id,n] of Object.entries(demand)) {
    const covered = Math.min(n,owned[id]||0)
    assigned += covered
    if (covered<n) missing[id]=n-covered
  }
  return {demand,missing,assigned}
}

export function compare(target, db, index, byId, current) {
  const additions = {}, planned = {}
  const rows = Object.entries(target).map(([id,qty])=>{
    const name = base(byId.get(id).name)
    const group = index.groups.get(normalize(name))
    const count = deck => group.reduce((n,c)=>n+(deck.cards[c.id]||0),0)
    const assigned = Math.min(qty,current ? count(current) : 0)
    let remaining = qty-assigned
    for (const c of group) {
      const free = Math.max(0,(db.owned[c.id]||0)-db.decks.reduce((n,d)=>n+(d.cards[c.id]||0),0))
      const take = Math.min(remaining,free)
      if (take>0) additions[c.id]=planned[c.id]=take
      remaining-=take
    }
    if (remaining) planned[id]=(planned[id]||0)+remaining
    const sources = db.decks.filter(d=>d!==current && count(d)).map(d=>({name:d.name,n:count(d)}))
    const busy = Math.min(remaining,sources.reduce((n,s)=>n+s.n,0))
    return {name,qty,assigned,available:qty-assigned-remaining,busy,missing:remaining-busy,sources}
  })
  return {rows,additions,planned}
}

// Collection imports preserve individual printings, including starred codes.
export function parseCollection(text, cards) {
  const names = new Map(), codes = new Map(), rows = new Map()
  function add(map,key,card) {
    if (!map.has(key)) map.set(key,[])
    map.get(key).push(card)
  }
  for (const c of cards) {
    add(names,normalize(c.name),c)
    const code = c.code.toLowerCase()
    add(codes,code,c)
    if (code.split('-').length===3) add(codes,code.slice(0,code.lastIndexOf('-')),c)
  }
  const errors = readLines(text,(line,qty)=>{
    const cleaned = line.toLowerCase().replace(/\(([a-z]{2,4})\)\s*#?(\d+[a-z*]*)$/,'$1-$2')
    const suffix = cleaned.match(/(?:^|\s)[[(]?([a-z]{2,4}-[a-z]*\d+[a-z*]*(?:-\d+)?)[\])]?$/i)
    let options
    if (suffix) {
      const title = normalize(cleaned.slice(0,suffix.index))
      options = codes.get(suffix[1])?.filter(c=>!title || [normalize(c.name),normalize(base(c.name))].includes(title))
    } else {
      options = names.get(normalize(line))
    }
    if (!options?.length) return false
    const key = options.map(c=>c.id).join(',')
    if (!rows.has(key)) rows.set(key,{options,qty:0})
    rows.get(key).qty += qty
    return true
  })
  return {rows:[...rows.values()],errors}
}

// Mass Entry uses double pipes between entries in share links.
export function massEntry(missing, byId) {
  const lines = Object.entries(missing).map(([id, qty]) => {
    const {name, code} = byId.get(id)
    const set = code.split('-')[0].toUpperCase()
    return `${qty} ${name.replace(' - ', ', ')} [${set}]`
  })
  const base = 'https://www.tcgplayer.com/massentry?productline=' +
    encodeURIComponent('Riftbound League of Legends Trading Card Game') + '&c='
  const links = []
  let url = base
  for (const line of lines) {
    const entry = encodeURIComponent(line)
    if (url !== base && url.length + 2 + entry.length > 1800) {
      links.push(url)
      url = base
    }
    url += (url === base ? '' : '||') + entry
  }
  if (url !== base) links.push(url)
  return {text: lines.join('\n'), links}
}
