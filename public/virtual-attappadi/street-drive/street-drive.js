(() => {
  'use strict';
  // Preselected public, mapped coordinates; MapChannels provides its own live Google route and imagery.
  const locations = {
    mannarkkad: [10.993086, 76.456567],
    ghat: [11.040486, 76.532267],
    viewpoint: [11.045478, 76.539148],
    mukkali: [11.058048, 76.540625],
    thavalam: [11.086971, 76.593827],
    agali: [11.105801, 76.655243],
    kottathara: [11.132347, 76.685894],
    anaikkatti: [11.116147, 76.747883],
  };
  const routes = {
    ghat: {name:'Churam Drive', start:'Attappadi Churam', end:'Mukkali', points:['ghat','viewpoint','mukkali']},
    full: {name:'Full Attappadi', start:'Mannarkkad', end:'Anaikkatti', points:['mannarkkad','viewpoint','mukkali','thavalam','agali','kottathara','anaikkatti']},
    valley: {name:'Valley Road', start:'Mukkali', end:'Agali', points:['mukkali','thavalam','agali']},
    border: {name:'Border Road', start:'Agali', end:'Anaikkatti', points:['agali','kottathara','anaikkatti']},
  };
  const $ = (id) => document.getElementById(id);
  let selected = 'ghat', reversed = false, loaded = false;
  function routeUrl() {
    const route = routes[selected];
    const points = reversed ? [...route.points].reverse() : route.points;
    const title = [reversed ? route.end : route.start, reversed ? route.start : route.end].join(' to ');
    // MapChannels v3 expects literal comma-separated coordinates and percent-encoded title text.
    // URLSearchParams escapes commas and emits plus signs, which its legacy parser does not read.
    return 'https://www.mapchannels.com/routemaps3/map.htm?route='+points.flatMap(p=>locations[p]).join(',')+
      '&title='+encodeURIComponent('Attappadi Virtual Drive - '+title)+'&map2d=1&refresh=1000&streetzoom=0';
  }
  function stopViewer() {
    if(loaded) $('street-frame').removeAttribute('src');
    loaded=false;
    $('street-frame').classList.add('is-hidden');
    $('preview').classList.remove('is-hidden');
    $('fullscreen').classList.add('is-hidden');
    $('load').textContent='▶ Start virtual drive';
    $('viewer-status').textContent='Ready · choose Start virtual drive';
  }
  function sync() {
    const route = routes[selected], from = reversed ? route.end : route.start, to = reversed ? route.start : route.end;
    $('route-title').textContent=from+' → '+to;
    $('direction-label').textContent='Towards '+to;
    $('reverse').setAttribute('aria-pressed',String(reversed));
    $('external').href=routeUrl();
    document.querySelectorAll('[data-route]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.route===selected)));
  }
  function start() {
    if(!loaded){
      $('street-frame').src=routeUrl();
      $('preview').classList.add('is-hidden');
      $('street-frame').classList.remove('is-hidden');
      $('fullscreen').classList.remove('is-hidden');
      $('viewer-status').textContent='MapChannels viewer · tap View Map and Play';
      $('load').textContent='↺ Reload selected route';
      loaded=true;
    } else {
      $('street-frame').src=routeUrl();
    }
    if(window.innerWidth<760) $('street-frame').scrollIntoView({behavior:'smooth',block:'start'});
  }
  document.querySelectorAll('[data-route]').forEach(btn=>btn.addEventListener('click',()=>{
    if(selected===btn.dataset.route)return;stopViewer();selected=btn.dataset.route;reversed=false;sync();
  }));
  $('reverse').addEventListener('click',()=>{stopViewer();reversed=!reversed;sync()});
  $('load').addEventListener('click',start);
  $('preview-load').addEventListener('click',start);
  $('fullscreen').addEventListener('click',async()=>{
    try{if($('street-frame').requestFullscreen)await $('street-frame').requestFullscreen();else location.assign(routeUrl())}
    catch{location.assign(routeUrl())}
  });
  sync();
})();
