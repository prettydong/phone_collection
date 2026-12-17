import { collection } from './collection.js'

const thumbnails = import.meta.glob('./thumbnails/*.png', {eager:true, import:'default'})
const names = { Nokia:'诺基亚', Motorola:'摩托罗拉', 'Sony Ericsson':'索爱 索尼爱立信', LG:'乐金 巧克力', Apple:'苹果', BlackBerry:'黑莓', Sharp:'夏普' }
const aliases = {
  5300:'5300XM',5700:'5700XM',7280:'口红机',v3:'刀锋 RAZRV3',aura:'圆屏',
  ngage:'掌机 游戏手机',iphone:'初代 2G',a1200:'明',bold:'黑莓9000',
}
const normalize = text => text.toLowerCase().replace(/[\s-]/g,'')

export function createGallery(select) {
  const rail = document.querySelector('#rail')
  const gallery = document.querySelector('#gallery')
  const tiles = document.querySelector('#tiles')
  const filters = document.querySelector('#filters')
  const search = document.querySelector('#search')
  const empty = document.querySelector('#no-results')
  const total = collection.length
  document.querySelector('#count').textContent = total
  let current, category = '全部'

  function buttonFor(spec, full) {
    const button = document.createElement('button')
    button.dataset.id = spec.id
    button.title = [spec.brand, spec.model, spec.series].join(' ')
    button.setAttribute('aria-label', button.title)
    const image = new Image()
    image.alt = ''
    const url = thumbnails['./thumbnails/' + spec.id + '.png']
    if (url) image.src = url
    else image.hidden = true
    const name = document.createElement('span')
    const brand = document.createElement('small')
    brand.textContent = spec.brand
    name.append(brand, spec.model)
    button.append(image, name)
    if (full) {
      const note = document.createElement('span')
      note.className = 'caption'
      note.textContent = spec.caption
      button.append(note)
    }
    button.onclick = () => {
      if (gallery.open) gallery.close()
      select(spec)
    }
    return button
  }

  const records = collection.map(spec => {
    const tile = buttonFor(spec, true)
    const tab = buttonFor(spec, false)
    rail.append(tab)
    tiles.append(tile)
    const local = (names[spec.brand] ?? '').split(' ').map(name=>name+spec.model).join(' ')
    return {
      spec, tile, tab,
      description: normalize([tile.title, spec.id, spec.caption, spec.category, local, aliases[spec.id], spec.hint,
        ...Object.values(spec.views).map(view=>view.label)].join(' ')),
    }
  })
  function filter() {
    const terms = search.value.trim().split(/\s+/).map(normalize)
    let matches = 0
    for (const {tile,spec,description} of records) {
      tile.hidden = (category !== '全部' && spec.category !== category) || !terms.every(term => description.includes(term))
      if (!tile.hidden) matches++
    }
    for (const b of filters.children) b.setAttribute('aria-pressed',b.textContent===category)
    empty.hidden = matches !== 0
    tiles.hidden = !matches
    tiles.scrollTop = 0
  }
  for (const group of ['全部','直板','翻盖','滑盖','旋转','特别设计']) {
    const b = document.createElement('button')
    b.textContent = group
    b.onclick = () => { category=group; filter() }
    filters.append(b)
  }
  function clear() {
    search.value = ''
    category = '全部'
    filter()
  }
  search.oninput = filter
  empty.querySelector('button').onclick = clear
  document.querySelector('#close-gallery').onclick = () => gallery.close()
  document.querySelector('#open-gallery').onclick = () => {
    gallery.showModal()
    clear()
  }
  gallery.onclick = event => {
    if (event.target !== gallery) return
    const r = gallery.getBoundingClientRect()
    if (event.clientX<r.left || event.clientY<r.top || event.clientX>r.right || event.clientY>r.bottom) gallery.close()
  }
  gallery.onkeydown = event => {
    if (event.key==='Enter' && event.target===search) tiles.querySelector('button:not([hidden])')?.click()
  }

  function reveal() {
    if (rail.clientHeight) current?.tab.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  new ResizeObserver(reveal).observe(rail)
  rail.addEventListener('wheel',e=>{
    if (rail.scrollWidth>rail.clientWidth && Math.abs(e.deltaY)>Math.abs(e.deltaX)) {
      e.preventDefault()
      rail.scrollLeft += e.deltaY
    }
  },{passive:false})
  function edges() {
    rail.toggleAttribute('data-start',rail.scrollTop+rail.scrollLeft > 2)
    rail.toggleAttribute('data-end',rail.scrollWidth-rail.clientWidth+rail.scrollHeight-rail.clientHeight-rail.scrollLeft-rail.scrollTop > 3)
  }
  rail.addEventListener('scroll',edges)
  new ResizeObserver(edges).observe(rail)
  window.addEventListener('keydown',event=>{
    if (gallery.open || document.querySelector('#comparison').open || document.body.hasAttribute('data-detail') || event.ctrlKey || event.altKey || event.metaKey) return
    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault()
      select(records[(records.indexOf(current)+(event.key==='PageUp'?-1:1)+total)%total].spec)
    }
  })
  return {
    sync(id) {
      current = records.find(record=>record.spec.id===id)
      for (const {tile,tab,spec} of records) {
        for (const b of [tab,tile]) b.setAttribute('aria-pressed',spec.id===id)
      }
      reveal()
      edges()
    },
  }
}
