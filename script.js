const menu=document.getElementById('menu'),nav=document.getElementById('nav');
menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Close navigation menu':'Open navigation menu')});
nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open navigation menu')}));
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&nav.classList.contains('open')){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open navigation menu');menu.focus()}});
const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');observer.unobserve(e.target)}}),{threshold:.12});document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
const progress=document.getElementById('progress');window.addEventListener('scroll',()=>{const max=document.documentElement.scrollHeight-innerHeight;progress.style.width=(max?scrollY/max*100:0)+'%'},{passive:true});

// Accessible space-experience controls: active section, motion toggle and back-to-top.
const motionToggle=document.getElementById('motion-toggle');
motionToggle?.addEventListener('click',()=>{
  const paused=document.body.classList.toggle('motion-paused');
  motionToggle.setAttribute('aria-pressed',String(paused));
  motionToggle.setAttribute('aria-label',paused?'Resume decorative motion':'Pause decorative motion');
  motionToggle.textContent=paused?'▶ Resume motion':'Ⅱ Pause motion';
});
const topButton=document.getElementById('back-to-top');
const updateTopButton=()=>topButton?.classList.toggle('visible',window.scrollY>520);
window.addEventListener('scroll',updateTopButton,{passive:true});
updateTopButton();
const sectionLinks=[...nav.querySelectorAll('a[href^="#"]')];
const sectionObserver=new IntersectionObserver(entries=>{
  entries.forEach(entry=>{
    if(!entry.isIntersecting)return;
    sectionLinks.forEach(link=>{
      const active=link.getAttribute('href')==='#'+entry.target.id;
      link.classList.toggle('active',active);
      if(active)link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  });
},{rootMargin:'-28% 0px -62% 0px',threshold:0});
document.querySelectorAll('main section[id]').forEach(section=>sectionObserver.observe(section));



// Dynamic portfolio entries uploaded through the private Omkar Control Center.
// Existing hand-written cards above remain untouched; published entries are appended.
(async function loadDynamicPortfolioEntries(){
  const config = window.PORTFOLIO_SUPABASE_CONFIG || {};
  if (!config.url || !config.anonKey || !window.supabase) return;

  const client = window.supabase.createClient(config.url, config.anonKey);
  const projectHost = document.getElementById('dynamic-projects');
  const certificateHost = document.getElementById('dynamic-certificates');
  if (!projectHost || !certificateHost) return;

  const safeExternalUrl = value => {
    if (!value) return '';
    try {
      const parsed = new URL(value);
      return ['https:', 'http:'].includes(parsed.protocol) ? parsed.href : '';
    } catch (_) { return ''; }
  };
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  };
  const link = (label, url) => {
    const href = safeExternalUrl(url);
    if (!href) return null;
    const a = make('a', 'link', label + ' ↗');
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
  };

  try {
    const { data, error } = await client
      .from('portfolio_items')
      .select('id,item_type,title,description,organization,completion_date,technologies,github_url,live_url,credential_url,asset_url')
      .eq('status', 'published')
      .order('created_at', { ascending: false });
    if (error) throw error;

    (data || []).forEach(item => {
      const card = make('article', 'skill reveal dynamic-card');
      card.append(make('div', 'symbol', item.item_type === 'project' ? '✦' : '✓'));
      card.append(make('p', 'eyebrow', item.item_type === 'project' ? 'ADDED PROJECT' : 'ADDED CERTIFICATE'));
      card.append(make('h3', '', item.title || 'Untitled'));
      if (item.organization) card.append(make('p', 'sub dynamic-meta', item.organization));
      if (item.completion_date) {
        const date = new Date(item.completion_date + 'T00:00:00');
        if (!Number.isNaN(date.getTime())) card.append(make('p', 'sub dynamic-meta', date.toLocaleDateString(undefined, {day:'numeric', month:'long', year:'numeric'})));
      }
      if (item.description) card.append(make('p', 'sub', item.description));

      if (item.item_type === 'project') {
        if (Array.isArray(item.technologies) && item.technologies.length) {
          const tags = make('div', 'tags');
          item.technologies.forEach(tag => tags.append(make('span', '', tag)));
          card.append(tags);
        }
        const actions = make('div', 'project-links');
        const source = link('View source code', item.github_url);
        const demo = link('Live demo', item.live_url);
        const asset = link('Project image', item.asset_url);
        [source, demo, asset].forEach(a => { if (a) actions.append(a); });
        if (actions.childElementCount) card.append(actions);
        projectHost.append(card);
      } else {
        const certificateUrl = safeExternalUrl(item.asset_url) || safeExternalUrl(item.credential_url);
        const certificateLink = link('View certificate', certificateUrl);
        if (certificateLink) card.append(certificateLink);
        const verifyLink = link('Verify credential', item.credential_url);
        if (verifyLink && item.asset_url) card.append(verifyLink);
        certificateHost.append(card);
      }
      observer.observe(card);
    });
  } catch (error) {
    console.error('Could not load additional portfolio entries:', error.message);
  }
})();

 
// Rocket exhaust cursor trail. Use mousemove for broad desktop-browser compatibility.
(function initRocketCursor(){
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cursor=document.createElement('div');
  cursor.id='rocket-cursor';
  cursor.setAttribute('aria-hidden','true');
  document.body.appendChild(cursor);
  let lastX=0,lastY=0,lastTime=0;
  window.addEventListener('mousemove',event=>{
    const x=event.clientX,y=event.clientY;
    cursor.style.left=x+'px';
    cursor.style.top=y+'px';
    cursor.classList.add('active');
    const now=performance.now();
    if(now-lastTime>18){
      const particle=document.createElement('span');
      particle.className='cursor-particle';
      particle.style.setProperty('--x',x+'px');
      particle.style.setProperty('--y',y+'px');
      particle.style.setProperty('--size',(5+Math.random()*9)+'px');
      particle.style.setProperty('--dx',((lastX-x)*.18+(Math.random()-.5)*24)+'px');
      particle.style.setProperty('--dy',((lastY-y)*.18+8+Math.random()*22)+'px');
      particle.style.setProperty('--life',(500+Math.random()*300)+'ms');
      document.body.appendChild(particle);
      particle.addEventListener('animationend',()=>particle.remove(),{once:true});
      lastTime=now;
    }
    lastX=x;
    lastY=y;
  },{passive:true});
  document.addEventListener('mouseleave',()=>cursor.classList.remove('active'));
  document.addEventListener('mouseenter',()=>cursor.classList.add('active'));
})();


// Interactive Indian launch-vehicle and mission reference selector.
// All content is educational reference text; this interface has no live ISRO data feed.
(function initIndianMissionExplorer(){
  const vehicles={
    lvm3:{name:'LVM3',description:"India's heavy-lift launch vehicle, used for missions including Chandrayaan-3.",kind:'Heavy lift'},
    pslv:{name:'PSLV',description:"The Polar Satellite Launch Vehicle is ISRO's versatile workhorse for launching satellites into a range of Earth orbits.",kind:'Multi-purpose launcher'},
    gslv:{name:'GSLV Mk II',description:"The Geosynchronous Satellite Launch Vehicle Mk II is designed to place communication satellites into geosynchronous transfer orbit.",kind:'Geosynchronous launcher'}
  };
  const missions={
    chandrayaan3:{name:'Chandrayaan-3',description:"India's lunar exploration mission demonstrated a successful soft landing near the Moon's south polar region and rover surface operations."},
    aditya1:{name:'Aditya-L1',description:"India's first space-based solar observatory, placed in a halo orbit around the Sun–Earth L1 point to study the Sun."},
    mom:{name:'Mars Orbiter Mission',description:"India's first interplanetary mission, also known as Mangalyaan, demonstrated the country's capability to reach and study Mars."},
    nisar:{name:'NISAR',description:"The NASA–ISRO Synthetic Aperture Radar mission is a joint Earth-observation mission designed to study changes in land and ice surfaces."}
  };
  const setPressed=(selector,active)=>document.querySelectorAll(selector).forEach(button=>{
    const selected=button.dataset.vehicle===active||button.dataset.mission===active;
    button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));
  });
  document.querySelectorAll('[data-vehicle]').forEach(button=>button.addEventListener('click',()=>{
    const item=vehicles[button.dataset.vehicle];if(!item)return;
    document.getElementById('vehicle-name').textContent=item.name;
    document.getElementById('vehicle-description').textContent=item.description;
    document.getElementById('vehicle-class').textContent=item.kind;
    setPressed('[data-vehicle]',button.dataset.vehicle);
  }));
  document.querySelectorAll('[data-mission]').forEach(button=>button.addEventListener('click',()=>{
    const item=missions[button.dataset.mission];if(!item)return;
    document.getElementById('mission-name').textContent=item.name;
    document.getElementById('mission-description').textContent=item.description;
    setPressed('[data-mission]',button.dataset.mission);
  }));
})();
