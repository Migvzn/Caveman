(function(){
'use strict';
var $=function(s,c){return(c||document).querySelector(s)},$$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};
var Q=new URLSearchParams(location.search),CALME=matchMedia('(prefers-reduced-motion:reduce)').matches||Q.has('still');
var racine=document.documentElement;if(CALME)racine.classList.add('fige');

/* ================= entrée 18 ans ================= */
var porte=$('#porte'),page=$('#page'),majeur=racine.classList.contains('majeur');
function entrer(){
  majeur=true;try{localStorage.setItem('bb-18','oui')}catch(e){}
  page.inert=false;document.body.style.overflow='';
  porte.classList.add('ouvre');
  setTimeout(function(){porte.remove()},CALME?0:900);
  Hero.entree();
}
if(!majeur){
  page.inert=true;document.body.style.overflow='hidden';
  $('#oui').addEventListener('click',entrer);
  $('#non').addEventListener('click',function(){
    $('#porte-titre').textContent='Reviens quand tu auras 18 ans.';
    $('#porte-texte').textContent='La vente d\'alcool est interdite aux mineurs.';
    $('.porte-choix').innerHTML='<button class="btn btn-clair" id="erreur">Je me suis trompé de bouton</button>';
    $('#erreur').addEventListener('click',function(){location.reload()});
    $('#erreur').focus();
  });
  porte.tabIndex=-1;porte.focus({preventScroll:true});
}else porte.remove();

/* ================= hero : carrousel Blendy ================= */
/* Pièces : [image, largeur/hauteur naturelles, bureau{x,y,w}, mobile{x,y,w}, options]
   Repère de 1440 × 900 unités, centré ; sur téléphone on voit x de 400 à 1040. */
var R={'bouteille-cerise':[870,1083],'bouteille-tropical':[870,1083],'bouteille-myrtille':[870,1083],cerises:[530,620],cerise:[267,520],myrtilles:[681,520],myrtille:[310,300],mangue:[725,460],feuille:[568,220],ananas:[721,480]};
var VUES=[
 {nom:'Les trois saveurs',cta:'Découvrir les saveurs',lien:'#saveurs',b:'#8E6BC4',bg:'linear-gradient(#C6B7DB 0 66%,#D3C7E6 78%,#BFAED8)',
  logo:{d:[196,104,1048],m:[412,176,616]},
  b3:1,
  pieces:[
   ['bouteille-cerise',[268,276,308],[396,352,262],{r:-3,sol:1}],
   ['bouteille-myrtille',[864,276,308],[782,352,262],{r:3,sol:1}],
   ['bouteille-tropical',[531,222,378],[537,292,366],{r:0,sol:1}],
   ['cerises',[158,470,172],[396,582,124],{r:-4,sol:1,k:'fruit'}],
   ['mangue',[404,560,222],[452,690,196],{r:0,sol:1,k:'fruit'}],
   ['ananas',[806,588,178],[742,712,150],{r:0,sol:1,k:'fruit'}],
   ['myrtilles',[1098,536,184],[902,632,136],{r:0,sol:1,k:'fruit'}]]},
 {nom:'Cerise',cta:'Où nous trouver',lien:'#trouver',b:'#CF1F3F',bg:'radial-gradient(circle at 50% 46%,#F9C6D6,#EE9DBB 62%)',mot:['Cerise','#CF1F3F',[96,470],[150,212]],
  pieces:[
   ['bouteille-cerise',[508,180,424],[478,262,484],{r:-7,flotte:1}],
   ['cerises',[196,372,196],[404,560,148],{r:-12,d:3.6,k:'fruit'}],
   ['cerise',[1064,178,104],[950,330,74],{r:16,d:4.4,k:'fruit'}],
   ['cerises',[1040,500,176],[880,680,140],{r:14,d:4,k:'fruit',sx:-1}],
   ['cerise',[388,214,70],[430,330,54],{r:-24,d:3.3,k:'fruit'}],
   ['cerises',[-70,640,330],[290,716,200],{r:18,k:'coin'}],
   ['cerise',[1338,96,190],[972,150,140],{r:-20,k:'coin'}]]},
 {nom:'Tropical',cta:'Où nous trouver',lien:'#trouver',b:'#F6B700',bg:'radial-gradient(circle at 50% 46%,#FFE8A0,#F7CF5A 62%)',mot:['Tropical','#E8590C',[120,376],[164,168]],
  pieces:[
   ['bouteille-tropical',[508,180,424],[478,262,484],{r:6,flotte:1}],
   ['mangue',[168,424,250],[398,600,176],{r:-14,d:4.2,k:'fruit'}],
   ['ananas',[1006,476,236],[862,700,174],{r:12,d:3.7,k:'fruit'}],
   ['ananas',[352,190,122],[414,350,88],{r:-22,d:3.4,k:'fruit'}],
   ['feuille',[1040,206,170],[910,350,120],{r:-18,d:4.6,k:'fruit'}],
   ['mangue',[-190,120,360],[262,96,200],{r:24,k:'coin'}],
   ['ananas',[1290,640,320],[948,800,200],{r:-14,k:'coin'}]]},
 {nom:'Myrtille-mûre',cta:'Où nous trouver',lien:'#trouver',b:'#3D86D8',bg:'radial-gradient(circle at 50% 46%,#C9E0FB,#92BDF0 62%)',mot:['Myrtille','#2A3FBF',[116,374],[164,166]],
  pieces:[
   ['bouteille-myrtille',[508,180,424],[478,262,484],{r:-6,flotte:1}],
   ['myrtilles',[178,420,236],[398,580,164],{r:-8,d:4.1,k:'fruit'}],
   ['myrtilles',[1012,486,212],[876,700,158],{r:12,d:3.6,k:'fruit',sx:-1}],
   ['myrtille',[1076,214,96],[944,350,72],{r:20,d:4.5,k:'fruit'}],
   ['myrtille',[388,206,78],[424,352,58],{r:-16,d:3.2,k:'fruit'}],
   ['myrtille',[-60,650,300],[300,740,170],{r:10,k:'coin'}],
   ['myrtilles',[1322,110,300],[966,90,180],{r:-16,k:'coin'}]]}
];
var IN={mot:.40,ombre:.30,bouteille:.15,fruit:.55,coin:.75},DUR=970,IN_DELAY=.5,IN_DUR=.42;
var T=[[0,0],[.031,.006],[.134,.012],[.206,.023],[.278,.047],[.34,.07],[.412,.105],[.485,.158],[.546,.246],[.583,.55],[.62,.825],[.69,.9],[.79,.94],[.85,.956],[.93,.975],[1,1]];
function couverture(t){for(var i=1;i<T.length;i++)if(t<=T[i][0]){var a=T[i-1],b=T[i],k=(t-a[0])/(b[0]-a[0]);k=k*k*(3-2*k);return a[1]+(b[1]-a[1])*k}return 1}

var Hero=(function(){
  var scene=$('#scene'),hero=$('#accueil'),i=Math.min(3,Math.max(0,parseInt(Q.get('slide'),10)||0)),slides=[],occupe=false,file=0,W=1,H=1,mob=null,raf=0;
  function u(v){return'calc(var(--u)*'+v+'px)'}
  function piece(p){
    var n=p[0],g=mob?p[2]:p[1],o=p[3]||{},r=R[n],h=g[2]*r[1]/r[0],img='<img src="img/'+n+'.webp" alt="" draggable="false" decoding="async">';
    var cl='it'+(o.sol||CALME?'':' flotte')+(o.k==='coin'?' flou':'');
    return'<div class="'+cl+'" style="left:'+u(g[0])+';top:'+u(g[1])+';width:'+u(g[2])+';height:'+u(h.toFixed(1))+';--r:'+(o.r||0)+'deg;--sx:'+(o.sx||1)+';--d:'+(o.d||4.4)+'s;--dl:-'+((g[0]*7%30)/10)+'s">'
      +(o.sol?'<div class="corps reflet">'+img+'</div>':'')+'<div class="corps">'+img+'</div></div>';
  }
  function couche(k,h){return'<div class="couche" data-k="'+k+'">'+h+'</div>'}
  function construire(v){
    var s=document.createElement('div');s.className='slide';s.style.setProperty('--bg',v.bg);s.style.visibility='hidden';
    var par={bouteille:'',fruit:'',coin:''},ombres='';
    v.pieces.forEach(function(p){
      var o=p[3]||{},k=o.k||'bouteille';par[k]+=piece(p);
      var g=mob?p[2]:p[1],h=g[2]*R[p[0]][1]/R[p[0]][0];
      if(o.sol)ombres+='<div class="ombre" style="left:'+u(g[0]-g[2]*.04)+';top:'+u(g[1]+h*.955)+';width:'+u(g[2]*1.08)+';height:'+u(g[2]*.13)+'"></div>';
      else if(k==='bouteille')ombres+='<div class="ombre" style="left:'+u(g[0]+g[2]*.12)+';top:'+u(g[1]+h*1.0)+';width:'+u(g[2]*.76)+';height:'+u(g[2]*.12)+'"></div>';
    });
    var mot;
    if(v.logo){var l=mob?v.logo.m:v.logo.d;mot='<div class="mot-hote" style="position:absolute;left:'+u(l[0])+';top:'+u(l[1])+';width:'+u(l[2])+'">'+$('#mot').innerHTML+'</div>'}
    else{var m=mob?v.mot[3]:v.mot[2];mot='<div class="mot" style="top:'+u(m[0])+';font-size:'+u(m[1])+';--mot:'+v.mot[1]+'">'+v.mot[0]+'</div>'}
    s.innerHTML='<div class="cadre">'+couche('mot',mot)+couche('ombre',ombres)+couche('bouteille',par.bouteille)+couche('fruit',par.fruit)+couche('coin',par.coin)+'</div>';
    s.couches=$$('.couche',s);return s;
  }
  function pose(s,f){s.couches.forEach(function(c){c.style.transform='translate3d('+f(c.dataset.k)+'px,0,0)'})}
  function mesurer(){
    W=hero.clientWidth;H=hero.clientHeight;var m=W<=820||W/H<=1;
    var un=Math.min(W/1440,H/900),fy=0;if(!m&&W/H>1.6)un=H/900;
    if(m){var haut=70,bas=$('.hero-bas').offsetTop-6;un=Math.min(W/640,(bas-haut)/700);fy=(haut+bas)/2-H/2-un*66}
    scene.style.setProperty('--u',un);scene.style.setProperty('--fy',fy+'px');
    if(m!==mob){mob=m;scene.innerHTML='';slides=VUES.map(function(v){var s=construire(v);scene.appendChild(s);return s})}
    slides.forEach(function(s,j){s.style.visibility=j===i?'visible':'hidden';s.style.clipPath='';s.style.zIndex=1;pose(s,function(){return 0})});
  }
  function ui(){
    var v=VUES[i];$('#cta-texte').textContent=v.cta;$('#cta').setAttribute('href',v.lien);
    $$('#billes button').forEach(function(b,j){b.setAttribute('aria-current',j===i)});
  }
  function aller(n,dir,geste){
    n=(n+VUES.length)%VUES.length;if(n===i)return;
    if(occupe){file=dir;return}
    var a=slides[i],b=slides[n];i=n;ui();
    if(geste)$('#annonce').textContent=VUES[n].nom;
    if(CALME){mesurer();return}
    occupe=true;var t0=0;b.style.visibility='visible';b.style.zIndex=1;a.style.zIndex=2;
    pose(b,function(k){return dir*IN[k]*W});
    function pas(now){
      if(!t0)t0=now;var t=Math.min(1,(now-t0)/DUR),c=couverture(t);
      a.style.clipPath=dir>0?'inset(0 '+(c*100)+'% 0 0)':'inset(0 0 0 '+(c*100)+'%)';
      pose(a,function(){return-dir*c*.14*W});
      var e=Math.min(1,Math.max(0,(t-IN_DELAY)/IN_DUR)),k=1-(1-e)*(1-e);
      pose(b,function(q){return dir*(1-k)*IN[q]*W});
      if(t<1)raf=requestAnimationFrame(pas);
      else{a.style.visibility='hidden';a.style.clipPath='';pose(a,function(){return 0});occupe=false;if(file){var d=file;file=0;aller(i+d,d)}}
    }
    raf=requestAnimationFrame(pas);
  }
  /* lecture automatique : s'arrête dès qu'on touche au carrousel */
  var auto=!CALME&&!Q.has('noauto'),visible=true,survol=false,minuteur=0;
  function relancer(){clearTimeout(minuteur);if(auto)minuteur=setTimeout(function(){if(visible&&!survol&&!document.hidden&&majeur)aller(i+1,1);relancer()},4200)}
  function geste(n,d){auto=false;clearTimeout(minuteur);aller(n,d,true)}
  new IntersectionObserver(function(e){visible=e[0].intersectionRatio>.5},{threshold:[0,.5,1]}).observe(hero);
  $('#billes').innerHTML=VUES.map(function(v,j){return'<button aria-label="'+v.nom+'" style="--b:'+v.b+'" data-j="'+j+'"><span aria-hidden="true">'+v.nom+'</span><i></i></button>'}).join('');
  $('#billes').addEventListener('click',function(e){var b=e.target.closest('button');if(b){var j=+b.dataset.j;geste(j,j>i?1:-1)}});
  $('#suiv').addEventListener('click',function(){geste(i+1,1)});
  $('#prec').addEventListener('click',function(){geste(i-1,-1)});
  $('.hero-bas').addEventListener('mouseenter',function(){survol=true});$('.hero-bas').addEventListener('mouseleave',function(){survol=false});
  document.addEventListener('keydown',function(e){
    if(!visible||!majeur||e.altKey||e.ctrlKey||e.metaKey||scrollY>innerHeight*.5)return;
    if(e.key==='ArrowRight')geste(i+1,1);if(e.key==='ArrowLeft')geste(i-1,-1);
  });
  var x0=null,y0=0;
  scene.addEventListener('pointerdown',function(e){x0=e.clientX;y0=e.clientY});
  addEventListener('pointerup',function(e){if(x0===null)return;var dx=e.clientX-x0,dy=e.clientY-y0;x0=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy))dx<0?geste(i+1,1):geste(i-1,-1)});
  addEventListener('pointercancel',function(){x0=null});
  var tr;addEventListener('resize',function(){clearTimeout(tr);tr=setTimeout(function(){cancelAnimationFrame(raf);occupe=false;file=0;mesurer()},80)});
  mesurer();ui();
  return{
    entree:function(){
      relancer();if(CALME)return;
      var e='cubic-bezier(.22,.8,.3,1)',s=slides[i];
      $$('.mot-logo g',s).forEach(function(g,j){g.animate([{transform:'translateY(130%)'},{transform:'translateY(-5%)',offset:.7},{transform:'none'}],{duration:760,delay:120+j*45,easing:e,fill:'backwards'})});
      $$('.mot',s).forEach(function(m){m.animate([{transform:'translate(-50%,60%)',opacity:0},{transform:'translate(-50%,0)',opacity:1}],{duration:800,easing:e,fill:'backwards'})});
      $$('[data-k=bouteille] .it',s).forEach(function(b,j){b.animate([{transform:'translateY(70%) rotate('+(j%2?9:-9)+'deg)',opacity:0},{opacity:1,offset:.3},{transform:'none',opacity:1}],{duration:900,delay:260+j*110,easing:e,fill:'backwards'})});
      $$('[data-k=fruit] .it',s).forEach(function(b,j){b.animate([{transform:'translateY(-60%) scale(.5)',opacity:0},{transform:'none',opacity:1}],{duration:700,delay:640+j*70,easing:'cubic-bezier(.3,1.5,.5,1)',fill:'backwards'})});
      $$('[data-k=ombre]',s).forEach(function(o){o.animate([{opacity:0},{opacity:1}],{duration:700,delay:600,fill:'backwards'})});
    }
  };
})();
if(majeur)Hero.entree();

/* ================= en-tête ================= */
var tete=$('#tete'),menu=$('#menu');
function fermer(){tete.classList.remove('menu');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Ouvrir le menu');document.body.style.overflow='';$('main').inert=false}
menu.addEventListener('click',function(){
  if(tete.classList.contains('menu'))return fermer();
  tete.classList.add('menu');menu.setAttribute('aria-expanded','true');menu.setAttribute('aria-label','Fermer le menu');document.body.style.overflow='hidden';$('main').inert=true;
});
$('#nav').addEventListener('click',function(e){if(e.target.closest('a'))fermer()});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&tete.classList.contains('menu')){fermer();menu.focus()}});
function defile(){tete.classList.toggle('plein',scrollY>$('#accueil').clientHeight-90)}
addEventListener('scroll',defile,{passive:true});defile();
var liens={};$$('#nav a').forEach(function(a){liens[a.hash.slice(1)]=a});
var suivi=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){Object.keys(liens).forEach(function(k){liens[k].removeAttribute('aria-current')});liens[e.target.id].setAttribute('aria-current','true')}})},{rootMargin:'-45% 0px -50% 0px'});
Object.keys(liens).forEach(function(k){suivi.observe(document.getElementById(k))});

/* ================= points de vente ================= */
var P=window.POINTS_DE_VENTE||[],ordre=P.slice(),actif=null,carte=null,reperes={},moi=null,pucesMoi=null;
var COUL={cerise:'#CF1F3F',tropical:'#F6B700',myrtille:'#3D86D8'};
$('#badge').textContent=P.length;$('#lien-carte').setAttribute('aria-label','Où nous trouver, '+P.length+' points de vente');
$('#intro').textContent='Trois commerces vendent des BooBoules à Paris et Maisons-Alfort, tous près de la ligne 8.';
$('#tout').textContent='Voir les '+P.length+' adresses';
function km(a,b){var r=Math.PI/180,x=Math.sin((b.lat-a.lat)*r/2),y=Math.sin((b.lon-a.lon)*r/2);return 12742*Math.asin(Math.sqrt(x*x+Math.cos(a.lat*r)*Math.cos(b.lat*r)*y*y))}
function dist(d){return d<1?Math.round(d*100)*10+'\u00a0m':(d<10?d.toFixed(1).replace('.',','):Math.round(d))+'\u00a0km'}
function adresse(p){return p.nom.replace(/\.$/,'')+', '+p.rue+', '+p.ville}
function mobile(){return innerWidth<=820||innerWidth<=innerHeight}
function lister(){
  $('#liste').innerHTML=ordre.map(function(p){
    var ouvert=actif===p.id,q=encodeURIComponent(adresse(p));
    return'<li><button class="lieu" data-id="'+p.id+'" aria-expanded="'+ouvert+'" aria-controls="d-'+p.id+'"><img src="img/bouteille-'+p.boule+'.webp" alt="" width="870" height="1083"><span><b>'+p.nom+'</b>'+p.rue+'<br>'+p.ville+'</span><span class="dist">'+(moi?dist(km(moi,p)):'')+'</span></button>'
      +'<div class="detail'+(ouvert?' ouvert':'')+'" id="d-'+p.id+'"><div><p>Métro 8, '+p.metro+'</p><div class="detail-actions"><a class="btn btn-encre" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination='+q+'">Y aller</a><button class="btn btn-clair" data-copie="'+p.id+'">Copier l\'adresse</button><a class="btn btn-clair" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query='+q+'">Voir les horaires</a></div></div></div></li>';
  }).join('');
}
function choisir(id,bouger){
  actif=actif===id&&bouger!=='carte'?null:id;
  $$('.lieu').forEach(function(b){var o=b.dataset.id===actif;b.setAttribute('aria-expanded',o);$('#d-'+b.dataset.id).classList.toggle('ouvert',o)});
  Object.keys(reperes).forEach(function(k){reperes[k].classList.toggle('actif',k===actif)});
  if(!carte)return;
  if(!actif)return cadrer();
  var p=P.filter(function(x){return x.id===actif})[0];
  carte.flyTo({center:[p.lon,p.lat],zoom:15.4,offset:[0,40],duration:CALME?0:1500,essential:!CALME});
}
$('#liste').addEventListener('click',function(e){
  var c=e.target.closest('[data-copie]'),b=e.target.closest('.lieu');
  if(b){
    choisir(b.dataset.id);
    /* téléphone : la carte est au-dessus de la liste, on la ramène à l'écran si elle est cachée */
    var k=$('#carte').getBoundingClientRect();
    if(mobile()&&actif&&k.bottom<66+k.height*.6)scrollTo({top:scrollY+k.top-76,behavior:CALME?'auto':'smooth'});
    return;
  }
  if(c){
    var p=P.filter(function(x){return x.id===c.dataset.copie})[0],txt=adresse(p),avant='Copier l\'adresse';
    function ok(){c.textContent='Adresse copiée';setTimeout(function(){c.textContent=avant},2200)}
    function non(){c.textContent='Copie bloquée par le navigateur';setTimeout(function(){c.textContent=avant},2800)}
    navigator.clipboard?navigator.clipboard.writeText(txt).then(ok,non):non();
  }
});
lister();

function cadrer(){
  if(!carte)return;var b=new maplibregl.LngLatBounds();P.forEach(function(p){b.extend([p.lon,p.lat])});if(moi&&km(moi,P[0])<60)b.extend([moi.lon,moi.lat]);
  var h=$('#carte').clientHeight,l=$('#carte').clientWidth;
  carte.fitBounds(b,{padding:{top:h*.2+30,bottom:h*.16+20,left:l*.14,right:l*.14},maxZoom:14,duration:CALME?0:1100,essential:!CALME});
}
$('#tout').addEventListener('click',function(){if(actif)choisir(actif);else cadrer()});

$('#moi').addEventListener('click',function(){
  var et=$('#etat'),bt=$('#moi'),tx=$('span',bt);
  if(!navigator.geolocation){et.textContent='Ton navigateur ne donne pas ta position. Choisis une adresse dans la liste.';return}
  tx.textContent='Recherche en cours';bt.disabled=true;
  navigator.geolocation.getCurrentPosition(function(g){
    tx.textContent='Trouver le plus proche';bt.disabled=false;
    moi={lat:g.coords.latitude,lon:g.coords.longitude};
    ordre=P.slice().sort(function(a,b){return km(moi,a)-km(moi,b)});
    var p=ordre[0];actif=null;lister();
    et.textContent='Le plus proche\u00a0: '+p.nom.replace(/\.$/,'')+', à '+dist(km(moi,p))+' à vol d\'oiseau.';
    if(carte){if(pucesMoi)pucesMoi.remove();var d=document.createElement('div');d.className='ici';pucesMoi=new maplibregl.Marker({element:d}).setLngLat([moi.lon,moi.lat]).addTo(carte)}
    choisir(p.id);
  },function(e){
    tx.textContent='Trouver le plus proche';bt.disabled=false;
    et.textContent=e.code===1?'Tu as refusé la localisation. Autorise-la dans les réglages du navigateur, ou choisis une adresse ci-dessous.':'Position introuvable pour le moment. Réessaie, ou choisis une adresse ci-dessous.';
  },{enableHighAccuracy:false,timeout:10000,maximumAge:300000});
});

/* fond de carte aux couleurs de la marque, tuiles OpenFreeMap */
function style(){
  var FR=['coalesce',['get','name:fr'],['get','name']],s='carte';
  function ligne(id,classes,coul,l1,l2,min){return{id:id,type:'line',source:s,'source-layer':'transportation',minzoom:min||0,filter:['match',['get','class'],classes,true,false],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':coul,'line-width':['interpolate',['exponential',1.5],['zoom'],10,l1,16,l2]}}}
  function plat(id,couche,coul,f){var o={id:id,type:'fill',source:s,'source-layer':couche,paint:{'fill-color':coul}};if(f)o.filter=f;return o}
  return{version:8,glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources:{carte:{type:'vector',url:'https://tiles.openfreemap.org/planet'}},
    layers:[
      {id:'fond',type:'background',paint:{'background-color':'#E9DEF3'}},
      plat('vert','landcover','#CFE3C4',['match',['get','class'],['grass','wood'],true,false]),
      plat('parc','park','#CFE3C4'),
      plat('eau','water','#8FBEF0'),
      {id:'bati',type:'fill',source:s,'source-layer':'building',minzoom:14,paint:{'fill-color':'#D9C9E8','fill-opacity':['interpolate',['linear'],['zoom'],14,0,15,1]}},
      ligne('rues',['minor','service'],'#F8F2FC',.2,11,12.5),
      ligne('moyennes',['secondary','tertiary'],'#F8F2FC',.7,16,10),
      ligne('grandes',['primary','trunk'],'#FFFFFF',1.2,20),
      ligne('autoroutes',['motorway'],'#FFFFFF',1.8,22),
      {id:'noms-rues',type:'symbol',source:s,'source-layer':'transportation_name',minzoom:14.5,layout:{'symbol-placement':'line','text-field':FR,'text-font':['Noto Sans Regular'],'text-size':12},paint:{'text-color':'#5B4570','text-halo-color':'#F8F2FC','text-halo-width':1.5}},
      {id:'metro',type:'symbol',source:s,'source-layer':'poi',minzoom:13.5,filter:['all',['==',['get','class'],'railway'],['match',['get','subclass'],['subway','station'],true,false]],layout:{'text-field':FR,'text-font':['Noto Sans Bold'],'text-size':12.5,'text-max-width':8},paint:{'text-color':'#4B46FF','text-halo-color':'#fff','text-halo-width':2}},
      {id:'villes',type:'symbol',source:s,'source-layer':'place',maxzoom:14.5,filter:['match',['get','class'],['city','town','suburb'],true,false],layout:{'text-field':FR,'text-font':['Noto Sans Bold'],'text-size':['match',['get','class'],'city',19,'town',13,11.5],'text-max-width':7,'symbol-sort-key':['get','rank']},paint:{'text-color':'#2B1240','text-halo-color':'#EFE6F6','text-halo-width':1.8}}
    ]};
}
function repli(){$('#repli').hidden=false;$('#carte-gl').style.display='none';$('#tout').hidden=true;$('#tout').style.display='none'}
function demarrerCarte(){
  var l=document.createElement('link');l.rel='stylesheet';l.href='vendor/maplibre/maplibre-gl.css';document.head.appendChild(l);
  var j=document.createElement('script');j.src='vendor/maplibre/maplibre-gl.js';j.onerror=repli;
  j.onload=function(){
    try{
      carte=new maplibregl.Map({container:'carte-gl',style:style(),center:[2.37,48.83],zoom:10.6,minZoom:8,maxZoom:18,cooperativeGestures:true,dragRotate:false,pitchWithRotate:false,attributionControl:false,
        locale:{'CooperativeGesturesHandler.WindowsHelpText':'Ctrl + molette pour zoomer','CooperativeGesturesHandler.MacHelpText':'⌘ + molette pour zoomer','CooperativeGesturesHandler.MobileHelpText':'Utilise deux doigts pour déplacer la carte','NavigationControl.ZoomIn':'Zoomer','NavigationControl.ZoomOut':'Dézoomer','AttributionControl.ToggleAttribution':'Sources de la carte','Map.Title':'Carte des points de vente'}});
    }catch(e){carte=null;return repli()}
    carte.touchZoomRotate.disableRotation();
    carte.addControl(new maplibregl.NavigationControl({showCompass:false}),'top-right');
    carte.addControl(new maplibregl.AttributionControl({compact:innerWidth<=820}),'bottom-right');
    P.forEach(function(p){
      var b=document.createElement('button');b.className='repere';b.type='button';b.setAttribute('aria-label',p.nom+', '+p.rue);b.style.setProperty('--b',COUL[p.boule]);
      b.innerHTML='<span class="repere-in"><img src="img/bouteille-'+p.boule+'.webp" alt=""></span>';
      b.addEventListener('click',function(e){e.stopPropagation();choisir(p.id,'carte');var li=$('.lieu[data-id="'+p.id+'"]');if(!mobile())li.scrollIntoView({block:'nearest',behavior:CALME?'auto':'smooth'})});
      new maplibregl.Marker({element:b,anchor:'bottom'}).setLngLat([p.lon,p.lat]).addTo(carte);reperes[p.id]=b;
      if(p.id===actif)b.classList.add('actif');
      /* deux commerces voisins : vus de loin, leurs repères s'écartent en éventail */
      var v=P.filter(function(x){return x!==p&&km(x,p)<1.5})[0];
      if(v)b.style.setProperty('--pente',(p.lon<v.lon?-34:34)+'deg');
    });
    function eloigne(){$('#carte').classList.toggle('loin',carte.getZoom()<13.6)}
    carte.on('zoom',eloigne);eloigne();
    window.__carte=carte;
    actif?choisir(actif,'carte'):cadrer();
  };
  document.head.appendChild(j);
}
new IntersectionObserver(function(e,o){if(e[0].isIntersecting){o.disconnect();demarrerCarte()}},{rootMargin:'600px'}).observe($('#carte'));
})();
