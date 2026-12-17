// See docs/launch-history.md for price and platform sources. Ratings and sales are collection notes.
const stories = {
  '5300': {
    year: 2006, size: '92.4 × 48.2 × 20.7',
    score: 8.9, ratings: { design: 8.8, innovation: 8.4, classic: 9.4 },
    badge: '青春街机',
    sales: '3,000万+', salesNote: '含 5200 · 系列累计',
    price: '¥2,478', market: '北京 · 行货首批报价', os: 'Nokia Series 40 第三版',
    priceSource: 'https://tech.sina.com.cn/mobile/n/2006-10-25/0623135873.shtml',
    title: '随身听藏进了滑盖',
    text: '2006 年，诺基亚在纽约发布 5300，主打的是把整套唱片带出门。插入 2 GB 的 microSD 卡，就能装下上百张专辑。合上滑盖，拇指仍能摸到屏幕左侧的三枚音乐键。',
    view: 'adapter', link: '装上耳机转接头',
  },
  'aura': {
    year: 2008, size: '96.9 × 47.6 × 18.6',
    score: 8.7, ratings: { design: 9.8, innovation: 9.1, classic: 7.8 },
    badge: '机械艺术',
    sales: '数万', salesNote: '估算',
    price: '¥14,800', market: '北京 · 行货到货价', os: '摩托罗拉 Linux / Java',
    priceSource: 'https://tech.sina.com.cn/mobile/n/2008-12-01/07502614090.shtml',
    title: '一枚会旋开的表盘',
    text: '2008 年，触屏手机正走向大众，摩托罗拉却从机械表里找到了灵感。AURA 把圆形屏幕安在旋盖轴心，用手拨动面盖时，瑞士制造的主轴承和钢制齿轮一起转动，表盘始终朝上。',
    view: 'jack', link: '观察齿轮传动',
  },
  '7610': {
    year: 2004, size: '109 × 53 × 19',
    score: 9.1, ratings: { design: 9.6, innovation: 8.9, classic: 9.2 },
    badge: '绝色先锋',
    sales: '500万+', salesNote: '估算',
    price: '¥5,400', market: '北京 · 上市报价', os: 'Symbian 7.0s · S60 第二版',
    priceSource: 'https://tech.sina.com.cn/mobile/n/2004-07-27/1401393655.shtml',
    title: '第一部百万像素诺基亚',
    text: '2004 年的汉诺威 CeBIT 展上，诺基亚带来了首款百万像素拍照手机 7610。它能把照片存到可更换的存储卡里。机身的两组对角一方一圆，按键顺着弧线散开，背面则用羽纹围住镜头。',
    view: 'keypad', link: '细看扇形键盘',
  },
  v3: {
    year: 2004, size: '98 × 53 × 13.9',
    score: 9.6, ratings: { design: 9.8, innovation: 9.3, classic: 9.9 },
    badge: '翻盖传奇',
    sales: '1.3亿+', salesNote: 'RAZR V3',
    price: '¥7,280', market: '深圳 · 上市报价', os: '摩托罗拉 P2K',
    priceSource: 'https://tech.sina.com.cn/mobile/n/2004-11-17/1034460577.shtml',
    title: '刀锋是怎样变薄的',
    text: '2004 年，摩托罗拉在芝加哥发布 RAZR V3。为了把合盖厚度压到 13.9 毫米，设计师把一整片金属做成键盘。最初以高价上市的银色「刀锋」，后来靠降价和多种配色走进了更多人的口袋。',
    view: 'keypad', link: '细看金属键盘',
  },
  '8800': {
    year: 2007, size: '109 × 45.6 × 14.6',
    score: 8.8, ratings: { design: 9.5, innovation: 7.9, classic: 9.1 },
    badge: '奢华标杆',
    sales: '1,500万', salesNote: '8800 系列累计',
    price: '¥9,590', market: '北京 · 2008 年欧版到货价', os: 'Nokia Series 40 第五版',
    priceSource: 'https://tech.sina.com.cn/mobile/n/2008-01-10/0600547510.shtml',
    title: '藏在镜面里的时钟',
    text: '2007 年，诺基亚同时推出 Arte 和蓝宝石版 Sapphire Arte。两款机型沿用 8800 系列的金属滑盖，加入了一个像看腕表的小动作。轻敲屏幕下的钢质饰板，深色玻璃上就浮出指针钟。',
    view: 'lcd', link: '近看 OLED 屏幕',
  },
  w800i: {
    year: 2005, size: '100 × 46 × 20.5',
    score: 9.2, ratings: { design: 9.0, innovation: 9.2, classic: 9.4 },
    badge: '音乐开山',
    sales: '1,500万', salesNote: 'W800 系列累计',
    price: '¥3,799', market: '广州 · 进口版到货价', os: '索尼爱立信自有系统',
    priceSource: 'https://tech.sina.com.cn/mobile/n/2005-08-17/1020695683.shtml',
    title: 'Walkman 第一次能打电话',
    text: '2005 年，索尼爱立信把 Walkman 的名字第一次印在手机上。W800i 随机附送立体声耳机和 512 MB 记忆棒。开机时还能单独选音乐模式，关闭手机通信功能，继续听歌。',
    view: 'jack', link: '拨动镜头盖',
  },
  n95: {
    year: 2007, size: '99 × 53 × 19–21',
    score: 9.5, ratings: { design: 9.2, innovation: 9.7, classic: 9.6 },
    badge: '全能机皇',
    sales: '700万+', salesNote: '初代 N95',
    price: '¥8,666', market: '北京 · 行货上市价', os: 'Symbian 9.2 · S60 第三版',
    priceSource: 'https://tech.sina.com.cn/mobile/n/2007-06-01/07411539896.shtml',
    title: '双向滑盖里的多媒体电脑',
    text: '2006 年发布、次年上市的 N95，被诺基亚称作「多媒体电脑」。它把 GPS、无线局域网和 500 万像素蔡司镜头装进一台滑盖机。屏幕向上推是数字键，往下推则露出一排媒体键。',
    view: 'adapter', link: '查看镜头拨环',
  },
  bold: {
    year: 2008, size: '114 × 66 × 15',
    score: 9.0, ratings: { design: 9.2, innovation: 8.5, classic: 9.3 },
    badge: '商务图腾',
    sales: '约 700万', salesNote: '估算',
    price: '¥6,150', market: '北京 · 2008 年 9 月改版机', os: 'BlackBerry OS 4.6',
    priceSource: 'https://mobile.zol.com.cn/106/1062761.html',
    title: '拇指写邮件的年代',
    text: '2008 年，黑莓推出首款 Bold。9000 把高速 3G 网络、横屏和全键盘放在一起，方便出差的人随时收发邮件。细看每排键帽，左右两边的斜面恰好分别朝向两只拇指。',
    view: 'keypad', link: '细看全键盘',
  },
  w550i: {
    year: 2005, size: '93 × 46.5 × 22.5',
    score: 8.6, ratings: { design: 9.1, innovation: 8.9, classic: 8.3 },
    badge: '潮流旋盖',
    sales: '300万+', salesNote: '估算',
    price: '¥3,080', market: '上海 · 欧版到货价', os: '索尼爱立信自有系统',
    priceSource: 'https://tech.sina.com.cn/mobile/n/2005-10-11/0830736759.shtml',
    title: '把 Walkman 横过来玩',
    text: '同在 2005 年，继直板 W800i 之后，索尼爱立信给 Walkman 手机换上旋盖。W550i 合起来能用外放听歌，横过来还有专用游戏键。想拨号时，旋开面盖，整排数字键就露了出来。',
    view: 'adapter', link: '查看旋转轴',
  },
  '7280': {
    year: 2004, size: '115 × 32 × 19',
    score: 8.5, ratings: { design: 9.7, innovation: 9.4, classic: 8.2 },
    badge: '前卫孤品',
    sales: '约 50万', salesNote: '估算',
    price: '¥5,400', market: '北京 · 2005 年行货上市价', os: 'Nokia Series 40',
    priceSource: 'https://tech.sina.com.cn/mobile/n/2005-02-02/1630522076.shtml',
    title: '一支没有数字键的口红',
    text: '2004 年，诺基亚在上海发布时尚系列，7280 是其中最细长的一款。为了让手机看起来像件随身配饰，设计师拿掉数字键，改用拨轮逐位选号，还在机身边缘留了一枚像衣标的织物商标。',
    view: 'adapter', link: '放大织标',
  },
  kg90: {
    year: 2006, size: '95 × 48 × 15.2',
    score: 8.8, ratings: { design: 9.4, innovation: 8.7, classic: 8.8 },
    badge: '美学爆款',
    sales: '2,100万', salesNote: '巧克力系列累计',
    price: '¥4,280', market: '北京 · 首批到货价', os: 'LG 自有系统',
    priceSource: 'https://tech.sina.com.cn/mobile/n/2006-04-14/0108903139.shtml',
    title: '黑巧克力里的一抹红',
    text: '2005 年底，LG 先在韩国推出「巧克力」手机。次年春天，中国市场迎来了 GSM 版 KG90。滑盖合起时正面像一整块黑色玻璃，推开后，原本隐形的触控键才会透出红光。',
    view: 'navigation', link: '查看红光触控区',
  },
  '903sh': {
    year: 2005, size: '109 × 50 × 29',
    score: 9.3, ratings: { design: 9.2, innovation: 9.6, classic: 9.2 },
    badge: '画质神话',
    sales: '约 150万', salesNote: '估算',
    price: '¥3,550', market: '广州 · 日版到货价', os: '夏普自有系统',
    priceSource: 'https://tech.sina.com.cn/mobile/n/2005-10-19/1134743126.shtml',
    title: '把取景器翻到外面',
    text: '2005 年夏天，沃达丰在日本推出夏普 903SH。它的 320 万像素 CCD 相机能靠镜片移动实现两倍光学变焦。转动上盖再合拢，主屏就成了横向取景器。',
    view: 'adapter', link: '观察双转轴',
  },
  '5700': {
    year: 2007, size: '108.2 × 50.5 × 17.3',
    score: 8.7, ratings: { design: 9.0, innovation: 9.1, classic: 8.5 },
    badge: '变形金刚',
    sales: '约 400万', salesNote: '估算',
    price: '¥3,188', market: '北京 · 行货上市价', os: 'Symbian 9.2 · S60 第三版',
    priceSource: 'https://tech.sina.com.cn/mobile/n/2007-06-12/08111557554.shtml',
    title: '会转身的音乐手机',
    text: '2007 年，诺基亚把 3250 的旋转键盘带到 XpressMusic 系列。5700 的下半部转过四分之一圈，镜头就能朝向自己，方便用 3G 网络打视频电话。再转一次，音乐键来到正面。',
    view: 'adapter', link: '近看旋转镜头',
  },
  ngage: {
    year: 2004, size: '118 × 68 × 22',
    score: 8.4, ratings: { design: 8.4, innovation: 9.3, classic: 8.7 },
    badge: '超前先驱',
    sales: '300万', salesNote: 'N-Gage 系列累计',
    price: '¥2,350', market: '国行 · 建议零售价', os: 'Symbian 6.1 · S60 第一版',
    priceSource: 'https://tech.sina.com.cn/mobile/n/2004-11-18/1817461620.shtml',
    title: '掌机也能贴着脸接电话',
    text: '初代 N-Gage 接电话时得把侧边贴在耳朵上，换游戏卡还要拆电池。2004 年的 QD 把听筒移到正面，又在下沿开出可热插拔的 MMC 卡槽。横握时，方向键和数字键仍分列屏幕两侧。',
    view: 'jack', link: '查看 MMC 卡槽',
  },
  iphone: {
    year: 2007, size: '115 × 61 × 11.6',
    score: 9.9, ratings: { design: 9.7, innovation: 10.0, classic: 10.0 },
    badge: '时代分水岭',
    sales: '612万', salesNote: '初代累计',
    price: '¥7,799', market: '北京 · 8 GB 进口版到货价', os: 'iPhone OS 1.0',
    priceSource: 'https://tech.sina.com.cn/t/2007-08-01/13441650627.shtml',
    title: '一块屏幕，三种身份',
    text: '2007 年 1 月，乔布斯在旧金山把初代 iPhone 介绍成宽屏 iPod、手机和上网设备。当年夏天，少量美版手机就出现在北京中关村，最初还得用美国运营商的卡激活。拨号盘和字母键盘都能随应用切换。',
    view: 'adapter', link: '翻看金属背壳',
  },
  t610: {
    year: 2003, size: '102 × 44 × 19',
    score: 9.0, ratings: { design: 9.3, innovation: 8.8, classic: 9.0 },
    badge: '翻身经典',
    sales: '1,500万', salesNote: '估算',
    price: '约 ¥4,000', market: '国内 · T610 进口版早期价', os: '索尼爱立信自有系统',
    priceSource: 'https://tech.sina.com.cn/other/2003-08-12/1501220044.shtml',
    title: '银与黑的分界线',
    text: '索尼与爱立信合资不到两年，设计师 Erik Ahlgren便为 T610 定下简洁的北欧轮廓。黑色上半部包住彩屏，银色下半部留给按键。内置相机和蓝牙让拍照、传图都能在掌中完成。',
    view: 'lcd', link: '对比屏幕视角',
  },
  v70: {
    year: 2002, size: '94 × 38 × 18.3',
    score: 8.6, ratings: { design: 9.6, innovation: 9.2, classic: 8.4 },
    badge: '旋盖鼻祖',
    sales: '约 80万', salesNote: 'V70 估算',
    price: '约 ¥5,000', market: '国行 · 发布会建议零售价', os: '摩托罗拉自有系统',
    priceSource: 'https://tech.sina.com.cn/it/t/2002-02-27/104411.shtml',
    title: '绕着屏幕旋转的听筒',
    text: '2002 年，V70 刚在北京商场亮相时，柜台标价一度比厂商建议价高出近两千元。它最引人注目的动作是接听电话时旋开面盖。听筒绕到上方，圆窗里的矩形屏幕却纹丝不动。',
    view: 'adapter', link: '近看天线与转轴',
  },
  '3310': {
    year: 2000, size: '113 × 48 × 22',
    score: 9.7, ratings: { design: 9.1, innovation: 8.8, classic: 10.0 },
    badge: '不朽神机',
    sales: '1.26亿', salesNote: '3310 系列累计',
    price: '¥1,980', market: '南京 · 2001 年初上市价', os: 'Nokia Series 20',
    priceSource: 'https://tech.sina.com.cn/it/t/61907.shtml',
    title: '短信可以写得更长了',
    text: '2000 年，一条普通英文短信只能写 160 个字符。3310 可以把三条串起来，写出长达 459 个字符的消息。换上喜欢的彩壳，再用方向键玩一局《贪吃蛇 II》，成了许多人对它的记忆。',
    view: 'adapter', link: '查看电池仓',
  },
  k800i: {
    year: 2006, size: '106 × 47 × 18',
    score: 9.2, ratings: { design: 9.1, innovation: 9.3, classic: 9.2 },
    badge: '影像标杆',
    sales: '1,000万+', salesNote: '估算',
    price: '¥3,799', market: '国内 · 港版到货价', os: '索尼爱立信 A100',
    priceSource: 'https://tech.sina.com.cn/mobile/n/2006-07-19/112842470.shtml',
    title: '从相机借来的快门',
    text: '2006 年，继 Walkman 音乐手机之后，索尼爱立信又把 Cyber-shot 相机品牌带进手机。K800i 配备氙气闪光灯，推开背盖就能横握拍摄。一次连拍九张的 BestPic 还能帮人挑出满意的瞬间。',
    view: 'jack', link: '查看镜头滑盖',
  },
  a1200: {
    year: 2006, size: '95.7 × 51.7 × 21.5',
    score: 9.1, ratings: { design: 9.4, innovation: 9.1, classic: 9.3 },
    badge: '华语传奇',
    sales: '300万+', salesNote: 'A1200',
    price: '¥4,390', market: '北京 · 上市报价', os: '摩托罗拉 Linux',
    priceSource: 'https://tech.sina.com.cn/mobile/n/2006-03-03/0746856466.shtml',
    title: '写在掌心的「明」',
    text: '2006 年，摩托罗拉将 A1200 命名为「明」。为了适应中文商务场景，它既能用笔手写汉字，也能用相机扫描名片，把姓名和电话转进通讯录。合上半透明翻盖，仍看得见屏幕上的来电。',
    view: 'keypad', link: '查看触控拨号盘',
  },
}

export function createStory(selectView, resize) {
  const root = document.querySelector('#phone-story')
  const toggle = root.querySelector('#story-toggle')
  const article = root.querySelector('article')
  const scroll = root.querySelector('.story-scroll')
  scroll.onscroll = () => scroll.toggleAttribute('data-scrolled', scroll.scrollTop > 0)
  const more = root.querySelector('#story-detail')
  const specs = root.querySelector('details')
  const price = root.querySelector('#story-price')
  const compact = matchMedia('(max-width: 879px), (max-height: 540px)')
  let collapsed = false

  function expand(open, relayout = true) {
    article.hidden = !open
    toggle.setAttribute('aria-expanded', open)
    toggle.setAttribute('aria-label', open ? '收起机型介绍' : '展开机型介绍')
    if (relayout) resize()
  }
  function updateLayout() {
    expand(!compact.matches && !collapsed)
  }
  compact.addEventListener('change', updateLayout)
  toggle.onclick = () => {
    if (!compact.matches) collapsed = !article.hidden
    expand(article.hidden)
  }
  document.addEventListener('pointerdown', event => {
    if (compact.matches && !article.hidden && !root.contains(event.target)) expand(false)
  })
  root.onkeydown = event => {
    if (event.key === ' ') event.stopPropagation()
    if (event.key !== 'Escape') return
    event.stopPropagation()
    if (!compact.matches) collapsed = true
    expand(false)
    toggle.focus()
  }

  specs.ontoggle = () => {
    if (!article.hidden) scroll.scrollTop = specs.open ? scroll.scrollHeight : 0
  }

  function setBar(key, value) {
    root.querySelector('#bar-' + key).style.width = (value * 10) + '%'
    root.querySelector('#val-' + key).textContent = value.toFixed(1)
  }

  return spec => {
    const story = stories[spec.id]
    document.body.toggleAttribute('data-wide-phone', !!spec.wide)
    root.querySelector('time').textContent = story.year
    root.querySelector('#story-shape').textContent = {
      '7280': '拨轮式', ngage: '横握式',
    }[spec.id] ?? spec.category
    specs.open = false
    price.href = story.priceSource
    price.querySelector('span').textContent = story.price
    price.title = '查看上市价格来源 · ' + story.market
    root.querySelector('#story-market').textContent = story.market
    root.querySelector('#story-os').textContent = story.os
    root.querySelector('#story-score').textContent = story.score.toFixed(1)
    root.querySelector('#story-badge').textContent = story.badge
    root.querySelector('#story-sales').textContent = story.sales
    root.querySelector('#story-sales-note').textContent = story.salesNote
    setBar('design', story.ratings.design)
    setBar('innovation', story.ratings.innovation)
    setBar('classic', story.ratings.classic)
    root.querySelector('h2').textContent = story.title
    root.querySelector('#story-history').textContent = story.text
    root.querySelector('#story-size').textContent = story.size + ' mm'
    root.querySelector('#story-pixels').textContent = (spec.id === 'aura' ? '直径 ' + spec.pixels[0] : spec.pixels.join(' × ')) + ' px'
    more.querySelector('span').textContent = story.link
    more.onclick = () => {
      if (compact.matches) expand(false)
      selectView(story.view)
      document.querySelector('#stage').focus({ preventScroll: true })
    }
    scroll.scrollTop = 0
    expand(!compact.matches && !collapsed, false)
  }
}
