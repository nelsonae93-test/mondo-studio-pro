const apps = [
  {
    name: 'Mondo Portfolio',
    colors: ['#e6dfff','#b197ff','#5825ea'],
    icon: `<g transform="rotate(-9 60 60)">
      <path d="M9 36Q9 24 21 24H45L56 34H99Q111 34 111 46V89Q111 101 99 101H21Q9 101 9 89Z"/>
      <g transform="rotate(16 67 43)">
        <rect x="33" y="14" width="67" height="59" rx="7" fill="white"/>
        <rect x="38" y="19" width="57" height="47" rx="4" fill="#ffbc8c"/>
        <circle cx="53" cy="32" r="7" fill="#fff1ca"/>
        <path d="M38 57L54 42L66 51L80 32L95 49V66H38Z" fill="#f7736e"/>
      </g>
      <rect x="9" y="48" width="102" height="54" rx="12" stroke="#ffffff99"/>
      <path d="M48 61H72" stroke="white" stroke-width="5" stroke-linecap="round"/>
    </g>`
  },
  {
    name: 'Mondo Workflow',
    colors: ['#d6eeff','#69cbff','#1850ee'],
    icon: `<g transform="rotate(-9 60 60)" stroke-linejoin="round">
      <path d="M60 30V59M27 85V55H93V85" fill="none" stroke="#3378ee" stroke-width="9"/>
      <rect x="37" y="7" width="46" height="36" rx="11" stroke="#fff9"/>
      <rect x="5" y="70" width="44" height="36" rx="11" stroke="#fff9"/>
      <rect x="71" y="70" width="44" height="36" rx="11" fill="#fff"/>
      <path d="M84 88L91 95L103 81" fill="none" stroke="#256bf6" stroke-width="5" stroke-linecap="round"/>
    </g>`
  },
  {
    name: 'Mondo QR Suite',
    colors: ['#d1f2e7','#37caab','#006659'],
    icon: `<g transform="rotate(8 60 60)">
      <rect x="14" y="14" width="92" height="92" rx="20" fill="white"/>
      <path fill-rule="evenodd" d="M27 27h29v29H27zM35 35v13h13V35zM64 27h29v29H64zM72 35v13h13V35zM27 64h29v29H27zM35 72v13h13V72zM64 64h10v10H64zM83 64h10v19H83zM64 83h19v10H64z"/>
    </g>`
  }
]

const grid = document.querySelector('#grid')
const search = document.querySelector('input')
const dialog = document.querySelector('dialog')
apps.forEach(({name, colors:[bg,light,dark], icon}, i) => {
  const card = document.createElement('button')
  card.className = 'card'
  card.innerHTML = `
    <span class="art" style="--bg:${bg}">
      <svg aria-hidden="true" viewBox="0 0 120 120" fill="url(#g${i})">
        <defs><linearGradient id="g${i}" x2=".35" y2="1">
          <stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/>
        </linearGradient></defs>
        ${icon}
      </svg>
    </span>
    <strong>${name}<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 19 19 5M6 5h13v13"/></svg></strong>`
  card.onclick = () => {
    if (i === 0) return location.assign(location.hostname.startsWith('nelsonae93-test-mondo-studio-pro') ? 'https://mondo-studio-pro.vercel.app/portfolio.html' : '/portfolio.html')
    document.querySelector('#title').textContent = name
    document.querySelector('#tool').textContent = 'Coming soon'
    dialog.showModal()
  }
  grid.append(card)
})
search.oninput = () => {
  const query = search.value.trim().toLowerCase()
  let count = 0
  for (const card of grid.children) {
    card.hidden = !card.textContent.toLowerCase().includes(query)
    if (!card.hidden) count++
  }
  document.querySelector('small').textContent = count
  document.querySelector('#empty').hidden = count > 0
}
