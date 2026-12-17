// The same three detail shortcuts point to different hardware on each phone.
const paths = {
  turn:'M5 7C7 2 17 2 19 7V13M19 13L16 10M19 13L22 10M19 17C17 22 7 22 5 17V11M5 11L8 14M5 11L2 14',
  headphones:'M3 14V11A9 9 0 0 1 21 11V14M3 12H7V20H3ZM17 12H21V20H17Z',
  port:'M4 6H20L22 10V16L19 18H5L2 16V10ZM7 10H17M9 14H15',
  twist:'M7 3H17Q19 3 19 5V13H5V5Q5 3 7 3ZM8 16C-2 20 11 23 18 19L16 17M18 19L17 22M12 12V17',
  flip:'M6 14L3 4Q3 2 5 2H13Q15 2 15.5 4L18 14M6 14H18L22 19Q23 21 21 21H9L5 16Z',
  camera:'M2 8Q2 6 4 6H7L9 3H15L17 6H20Q22 6 22 8V18Q22 20 20 20H4Q2 20 2 18ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13Z',
  screen:'M6 2H18Q20 2 20 4V20Q20 22 18 22H6Q4 22 4 20V4Q4 2 6 2ZM7 6H17V15H7ZM11 18.5H13',
  rails:'M5 3H8V21H5ZM16 3H19V21H16ZM12 6V18M10 8L12 6L14 8M10 16L12 18L14 16',
  music:'M10 17V6L20 4V15M10 17A3.5 3 0 1 1 3 17A3.5 3 0 1 1 10 17ZM20 15A3.5 3 0 1 1 13 15A3.5 3 0 1 1 20 15Z',
}
const iconSets = {
  '5700': ['twist', null, 'camera'],
  v3: ['flip', 'screen', 'camera'],
  n95: [null, null, 'camera'],
  w800i: ['camera', 'camera', 'music'],
  kg90: [null, 'camera', 'rails'],
}
const elements = ['#slide','[data-view=jack]','[data-view=adapter]'].map(query => {
  const svg = document.querySelector(query + ' svg')
  return {svg, original: Array.from(svg.childNodes)}
})

export function setIcons(spec) {
  const set = iconSets[spec.id] ?? [spec.controlIcon, ...(spec.detailIcons ?? [])]
  elements.forEach(({svg, original}, i) => {
    const data = paths[set[i]]
    if (!data) return svg.replaceChildren(...original)
    const path = document.createElementNS(svg.namespaceURI,'path')
    path.setAttribute('d',data)
    svg.replaceChildren(path)
  })
}
