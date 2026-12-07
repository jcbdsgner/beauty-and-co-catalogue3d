/* Sapin des Almadies, en 3D (three.js r187).
   D'après les photos et la vidéo de la cliente (~/Downloads/sapin) : sapin floqué de neige d'environ 2,4 m, guirlande dense
   blanc chaud, boules blanches mates, ivoire pailletées, nacrées et en verre, nœuds en satin ivoire avec broche,
   gerbe de brins dorés en cime, paquets en papier doré avec ruban blanc et nœud frisé.
   Les rameaux sont des cartes texturées (rameaux.png, rendues dans Blender par blender/sapin.py).
   Usage :  const s=Sapin.build(THREE,{base:'sapin/'});scene.add(s.group);  … chaque image : s.update(temps)
   Repère : mètres, Y en haut, origine au pied du sapin, l'avant (+Z) vers la pièce. */
(function(){
const Sapin={};
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]}

Sapin.build=function(T,o){
  o=o||{};const base=o.base??'sapin/',r=rng(o.seed||7),loader=o.loader||new T.TextureLoader();
  const H=o.height||2.4,Y0=.34,RB=o.radius||.66;            /* hauteur du feuillage, première rangée de branches, rayon au pied */
  const g=new T.Group();g.name='sapin';
  const lin=h=>new T.Color(h).convertSRGBToLinear();
  const R=y=>{const t=Math.min(1,Math.max(0,(y-Y0)/(H-Y0)));return RB*Math.pow(1-t,.92)*(1+.05*Math.sin(t*Math.PI))+.04};
  const tex=loader.load(base+'rameaux.webp');tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
  const CELL=[[0,.5],[.5,.5],[0,0],[.5,0]];                  /* A, B, C (bout, plus de neige), G (brin doré) : coin bas-gauche en uv */

  /* ---------- feuillage : cartes réunies dans une seule géométrie ---------- */
  const P=[],N=[],U=[],C=[],I=[];
  const tmp=new T.Vector3(),ax=new T.Vector3(),up=new T.Vector3(),sd=new T.Vector3(),nn=new T.Vector3();
  function card(p,dir,roll,size,cell,shade,outN){
    /* rameau : de p vers p+dir*size ; la face regarde vers « up » tourné de roll autour de dir */
    ax.copy(dir).normalize();up.set(0,1,0);sd.crossVectors(ax,up).normalize();up.crossVectors(sd,ax).normalize();
    const c=Math.cos(roll),s=Math.sin(roll);const n=new T.Vector3().copy(up).multiplyScalar(c).addScaledVector(sd,s);
    const w=new T.Vector3().crossVectors(n,ax).normalize();         /* largeur de la carte */
    const hl=size/2,b=P.length/3,[u0,v0]=CELL[cell];
    const q=[[0,-hl,0,0],[size,-hl,1,0],[size,hl,1,1],[0,hl,0,1]];
    /* normale de lumière : moitié carte, moitié vers l'extérieur du sapin (volume doux) */
    nn.copy(n);if(nn.dot(outN)<0)nn.negate();nn.multiplyScalar(.45).addScaledVector(outN,.55).normalize();
    for(const[a,bb,uu,vv]of q){tmp.copy(p).addScaledVector(ax,a-.015*size).addScaledVector(w,bb);P.push(tmp.x,tmp.y,tmp.z);N.push(nn.x,nn.y,nn.z);U.push(u0+.03125+uu*.4375,v0+.03125+(1-vv)*.4375);C.push(shade,shade,shade)}
    I.push(b,b+1,b+2,b,b+2,b+3)}
  /* branches en étages, de bas en haut */
  const branches=[];
  for(let y=Y0;y<H-.12;y+=.045+.02*(1-(y-Y0)/(H-Y0))+r()*.015){
    const rad=R(y),n=Math.max(7,Math.round(2*Math.PI*rad/.085)),off=r()*6.28;
    for(let k=0;k<n;k++){
      const a=off+k/n*Math.PI*2+(r()-.5)*.35,reach=rad*(.93+r()*.12),yy=y+(r()-.5)*.05,sl=.12+.14*(rad/RB);   /* pente : la branche descend vers son bout */
      const out=new T.Vector3(Math.cos(a),0,Math.sin(a)),sdv=new T.Vector3(-out.z,0,out.x),outN=new T.Vector3(out.x,.35,out.z).normalize();
      const at=dist=>new T.Vector3(out.x*dist,yy-sl*dist*dist/Math.max(.2,reach),out.z*dist);
      /* cartes du bout vers le cœur : la pointe de la dernière touche la silhouette */
      for(let i=0,dist=reach;dist>.08;i++){
        const size=Math.min(.34,.24+r()*.1,Math.max(.12,dist*.9)),st=Math.max(0,dist-size*.92),last=i===0;
        const p0=at(st),p1=at(st+size),d=p1.sub(p0);d.addScaledVector(sdv,(r()-.5)*.12*size);d.y+=(r()-.4)*.05*size;
        const shade=.18+.82*Math.pow(Math.min(1,(st+size)/Math.max(.25,reach)),1.6);
        const cell=last?2:(r()<.5?0:1);
        card(p0,d,(r()-.5)*1.1,size,cell,shade,outN);
        card(p0,d,(r()<.5?1:-1)*(1.15+r()*.4),size*.9,cell,shade*.92,outN);
        if(r()<.5){const dd=d.clone().normalize().multiplyScalar(.7).addScaledVector(sdv,r()<.5?.7:-.7);card(p0,dd,(r()-.5)*1.2,size*.8,r()<.5?0:1,shade*.95,outN)}
        dist=st+size*.15-.02;
      }
    }
  }
  /* pointe : quelques rameaux dressés */
  for(let k=0;k<12;k++){const a=k/12*6.28+r(),out=new T.Vector3(Math.cos(a),0,Math.sin(a));
    const p=new T.Vector3(0,H-.24+r()*.06,0),d=new T.Vector3(out.x*.25,1,out.z*.25);card(p,d,r()*6.28,.28,2,.9,new T.Vector3(out.x,.6,out.z).normalize())}
  const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(P,3));fg.setAttribute('normal',new T.Float32BufferAttribute(N,3));
  fg.setAttribute('uv',new T.Float32BufferAttribute(U,2));fg.setAttribute('color',new T.Float32BufferAttribute(C,3));fg.setIndex(I);fg.computeBoundingSphere();
  const folMat=new T.MeshStandardMaterial({map:tex,alphaTest:.5,side:T.DoubleSide,vertexColors:true,roughness:.92,metalness:0});
  folMat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection = 1.0;')};
  const fol=new T.Mesh(fg,folMat);
  fol.castShadow=true;fol.receiveShadow=false;g.add(fol);
  /* cœur sombre : on ne voit pas à travers */
  const core=new T.Mesh(new T.ConeGeometry(RB*.5,H-Y0-.3,28,1,true),new T.MeshBasicMaterial({color:lin('#4a4e48')}));core.position.y=Y0+(H-Y0-.3)/2-.05;g.add(core);
  const trunk=new T.Mesh(new T.CylinderGeometry(.035,.045,Y0+.15,10),new T.MeshStandardMaterial({color:lin('#3b2d21'),roughness:.9}));trunk.position.y=(Y0+.15)/2;g.add(trunk);

  /* points à la surface du sapin (pour lumières et décorations) */
  function onSurface(y,a,k){const rad=R(y)*k;return new T.Vector3(Math.cos(a)*rad,y-.02,Math.sin(a)*rad)}

  /* ---------- guirlande : ~750 petites ampoules blanc chaud, un peu enfoncées dans les branches ---------- */
  const NL=o.lights||1000,lp=[];
  for(let i=0;i<NL;i++){const y=Y0+.02+Math.pow(r(),1.12)*(H-Y0-.12),a=r()*6.283;lp.push(onSurface(y,a,.72+r()*.3))}
  const bulbMat=new T.MeshBasicMaterial({color:new T.Color(1,.78,.45).multiplyScalar(2.2),toneMapped:false});
  const bulbs=new T.InstancedMesh(new T.SphereGeometry(.0055,6,4),bulbMat,NL),m4=new T.Object3D();
  lp.forEach((p,i)=>{m4.position.copy(p);m4.updateMatrix();bulbs.setMatrixAt(i,m4.matrix)});g.add(bulbs);
  /* halo de chaque ampoule */
  const [gc,gx]=canvas(64,64),gr=gx.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(255,236,200,1)');gr.addColorStop(.12,'rgba(255,214,150,.75)');gr.addColorStop(.4,'rgba(255,190,110,.16)');gr.addColorStop(1,'rgba(255,180,100,0)');gx.fillStyle=gr;gx.fillRect(0,0,64,64);
  const gt=new T.CanvasTexture(gc);gt.colorSpace=T.SRGBColorSpace;
  const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(lp.flatMap(p=>[p.x,p.y,p.z]),3));
  const ph=new Float32Array(NL);for(let i=0;i<NL;i++)ph[i]=r()*6.28;pg.setAttribute('ph',new T.BufferAttribute(ph,1));
  const glowMat=new T.PointsMaterial({map:gt,size:o.glow||.075,sizeAttenuation:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,opacity:.85});
  const glow=new T.Points(pg,glowMat);glow.renderOrder=2;g.add(glow);

  /* ---------- textures de paillettes et de papier ---------- */
  function glitterNormal(){const n=256,[c,x]=canvas(n,n),im=x.createImageData(n,n);
    for(let j=0;j<n;j+=2)for(let i=0;i<n;i+=2){const a=r()*6.28,t=r()*.9,nx=Math.cos(a)*t,ny=Math.sin(a)*t,nz=Math.sqrt(1-t*t);
      for(let dj=0;dj<2;dj++)for(let di=0;di<2;di++){const k=((j+dj)*n+i+di)*4;im.data[k]=(nx*.5+.5)*255;im.data[k+1]=(ny*.5+.5)*255;im.data[k+2]=(nz*.5+.5)*255;im.data[k+3]=255}}
    x.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,2);return t}
  const GLN=glitterNormal();
  function paperBump(){const n=512,[c,x]=canvas(n,n);x.fillStyle='#808080';x.fillRect(0,0,n,n);
    for(let i=0;i<260;i++){x.strokeStyle=`rgba(${r()<.5?255:0},${r()<.5?255:0},${r()<.5?255:0},${.05+r()*.08})`;x.lineWidth=.5+r()*1.5;x.beginPath();let px=r()*n,py=r()*n;x.moveTo(px,py);
      for(let k=0;k<4;k++){px+=(r()-.5)*90;py+=(r()-.5)*90;x.lineTo(px,py)}x.stroke()}
    const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t}

  /* ---------- boules ---------- */
  const env=o.envIntensity??1;
  const BM={
    mat:new T.MeshStandardMaterial({color:lin('#f7f5f0'),roughness:.42,envMapIntensity:.5*env}),
    glit:new T.MeshStandardMaterial({color:lin('#f6f2ea'),roughness:.4,metalness:.18,normalMap:GLN,normalScale:new T.Vector2(1.1,1.1),envMapIntensity:1.2*env}),
    pearl:new T.MeshPhysicalMaterial({color:lin('#f2eee6'),roughness:.28,metalness:.15,clearcoat:.6,clearcoatRoughness:.25,sheen:.6,sheenColor:lin('#fff4e0'),envMapIntensity:env}),
    glass:new T.MeshPhysicalMaterial({color:lin('#ede7dc'),roughness:.08,transmission:0,transparent:true,opacity:.42,clearcoat:1,envMapIntensity:1.4*env,depthWrite:false}),
    champ:new T.MeshStandardMaterial({color:lin('#e8dcc4'),roughness:.32,metalness:.45,normalMap:GLN,envMapIntensity:1.2*env}),
    cap:new T.MeshStandardMaterial({color:lin('#d7d2c8'),roughness:.25,metalness:1,envMapIntensity:env})};
  const ballGeo=new T.SphereGeometry(1,28,20),capGeo=new T.CylinderGeometry(.13,.15,.16,12),dropGeo=(()=>{const pts=[];for(let i=0;i<=20;i++){const t=i/20,a=t*Math.PI;pts.push(new T.Vector2(Math.sin(a)*(1-.55*t)*.55,-Math.cos(a)*1.1+.1*t))}return new T.LatheGeometry(pts,20)})();
  /* motif doré sur les boules de verre : un fil d'or en spirale, comme sur la photo */
  const goldWire=new T.MeshStandardMaterial({color:lin('#cdb27a'),metalness:1,roughness:.3,envMapIntensity:env});
  const placed=[];
  function free(p,rad){return placed.every(q=>q.p.distanceTo(p)>q.r+rad+.06)}
  const kinds=[['mat',.32],['glit',.32],['pearl',.14],['glass',.14],['champ',.08]];
  const pick=()=>{let x=r();for(const[k,w]of kinds){if((x-=w)<0)return k}return'mat'};
  const NB=o.balls||62;let tries=0;
  while(placed.length<NB&&tries++<4000){
    const y=Y0+.12+Math.pow(r(),.9)*(H-Y0-.42),a=r()*6.283,low=1-(y-Y0)/(H-Y0);
    const rad=(.03+r()*.018+.016*low)*(r()<.12?1.2:1),k=pick();
    const p=onSurface(y,a,.9);p.addScaledVector(new T.Vector3(Math.cos(a),0,Math.sin(a)),rad*.3);
    if(!free(p,rad))continue;placed.push({p,r:rad});
    const bg=new T.Group();bg.position.copy(p);g.add(bg);
    if(k==='champ'){const d=new T.Mesh(dropGeo,BM.champ);d.scale.set(rad*.85,rad*1.2,rad*.85);d.position.y=-rad*.2;bg.add(d)}
    else{const b=new T.Mesh(ballGeo,BM[k]);b.scale.setScalar(rad);b.castShadow=k!=='glass';bg.add(b);
      if(k==='glass'){const sp=[];for(let i=0;i<=60;i++){const t=i/60,th=t*Math.PI*4,ph2=(t-.5)*Math.PI*.9;sp.push(new T.Vector3(Math.cos(th)*Math.cos(ph2),Math.sin(ph2),Math.sin(th)*Math.cos(ph2)).multiplyScalar(rad*.97))}
        bg.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(sp),80,rad*.025,4),goldWire));
        const inner=new T.Mesh(ballGeo,new T.MeshStandardMaterial({color:lin('#f6efe2'),roughness:.6,transparent:true,opacity:.35}));inner.scale.setScalar(rad*.5);bg.add(inner)}}
    const cap=new T.Mesh(capGeo,BM.cap);cap.scale.setScalar(rad);cap.position.y=rad*(k==='champ'?.95:1.02);bg.add(cap)}

  /* ---------- nœuds en satin ivoire, broche brillante au centre ---------- */
  function ribbon(path,width,twist,wv){/* bande le long d'un chemin (Vector3[]) ; wv = sens de la largeur (Y par défaut : on voit la face du ruban) */
    const pos=[],nor=[],ind=[];const n=path.length;
    for(let i=0;i<n;i++){const p=path[i],tg=path[Math.min(n-1,i+1)].clone().sub(path[Math.max(0,i-1)]).normalize();
      const w=(wv||new T.Vector3(0,1,0)).clone();w.addScaledVector(tg,-w.dot(tg)).normalize();if(twist)w.applyAxisAngle(tg,twist(i/(n-1)));const nr=new T.Vector3().crossVectors(tg,w).normalize();
      for(const s of[-1,1]){const q=p.clone().addScaledVector(w,s*width/2);pos.push(q.x,q.y,q.z);nor.push(nr.x,nr.y,nr.z)}
      if(i<n-1){const b=i*2;ind.push(b,b+1,b+3,b,b+3,b+2)}}
    const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(pos,3));gg.setAttribute('normal',new T.Float32BufferAttribute(nor,3));gg.setIndex(ind);return gg}
  const satin=new T.MeshPhysicalMaterial({color:lin('#f3efe8'),roughness:.34,metalness:0,emissive:lin('#15130f'),sheen:1,sheenRoughness:.3,sheenColor:lin('#ffffff'),side:T.DoubleSide,envMapIntensity:env});
  const brooch=new T.MeshStandardMaterial({color:lin('#f0f0f4'),metalness:1,roughness:.12,envMapIntensity:1.6*env});
  function bowGroup(){const bw=new T.Group(),W=.05;
    for(const s of[-1,1]){/* boucle aplatie : le ruban part vers l'extérieur devant et revient derrière, sa face vers nous */
      const lp2=[];for(let i=0;i<=40;i++){const t=i/40*Math.PI*2,x=(1-Math.cos(t))*.5;lp2.push(new T.Vector3(s*x*.08,x*.03+.01*Math.sin(t)*x,.04*Math.sin(t)*(.35+.65*x)+.008))}
      bw.add(new T.Mesh(ribbon(lp2,W,t=>s*.3*Math.sin(t*Math.PI*2)),satin));
      /* pan qui tombe, bout coupé en V */
      const tl=[];for(let i=0;i<=16;i++){const t=i/16;tl.push(new T.Vector3(s*(.006+t*.04),-t*.12,.006+.008*Math.sin(t*3)))}
      bw.add(new T.Mesh(ribbon(tl,W*.9,t=>s*.35*t,new T.Vector3(1,0,0)),satin))}
    const knot=new T.Mesh(new T.SphereGeometry(1,16,10),satin);knot.scale.set(.022,.026,.016);bw.add(knot);
    const br=new T.Mesh(new T.IcosahedronGeometry(.013,0),brooch);br.position.z=.016;br.scale.z=.5;bw.add(br);
    for(let i=0;i<8;i++){const st=new T.Mesh(new T.IcosahedronGeometry(.0045,0),brooch);const a=i/8*6.28;st.position.set(Math.cos(a)*.018,Math.sin(a)*.018,.012);bw.add(st)}
    return bw}
  const NBW=o.bows||13;let nb=0;tries=0;
  while(nb<NBW&&tries++<2000){const y=Y0+.2+r()*(H-Y0-.5),a=r()*6.283,p=onSurface(y,a,.9);
    p.addScaledVector(new T.Vector3(Math.cos(a),0,Math.sin(a)),.035);if(!free(p,.07))continue;placed.push({p,r:.07});
    const b=bowGroup();b.position.copy(p);b.rotation.y=Math.PI/2-a;b.rotation.z=(r()-.5)*.35;b.scale.setScalar(.85+r()*.35);g.add(b);nb++}

  /* ---------- cime : gerbe de brins dorés pailletés + un nœud ---------- */
  const pickMat=new T.MeshStandardMaterial({map:tex,alphaTest:.45,side:T.DoubleSide,color:lin('#fffaf0'),metalness:.1,roughness:.4,emissive:lin('#8a7a5e'),envMapIntensity:1.3*env});
  {P.length=N.length=U.length=C.length=I.length=0;
    for(let k=0;k<11;k++){const a=r()*6.28,el=.75+r()*.75,p=new T.Vector3(Math.cos(a)*.02,H-.16+r()*.06,Math.sin(a)*.02);
      const d=new T.Vector3(Math.cos(a)*Math.cos(el),Math.sin(el),Math.sin(a)*Math.cos(el));card(p,d,r()*6.28,.24+r()*.1,3,1,d.clone())}
    const tg=new T.BufferGeometry();tg.setAttribute('position',new T.Float32BufferAttribute(P,3));tg.setAttribute('normal',new T.Float32BufferAttribute(N,3));tg.setAttribute('uv',new T.Float32BufferAttribute(U,2));tg.setIndex(I);
    g.add(new T.Mesh(tg,pickMat));
    const tb=bowGroup();tb.position.set(0,H-.32,R(H-.32)*.85+.03);tb.scale.setScalar(1.1);g.add(tb)}

  /* ---------- paquets en papier doré, ruban blanc, nœud frisé blanc ---------- */
  const paper=new T.MeshStandardMaterial({color:lin('#c9b26c'),metalness:.2,roughness:.42,bumpMap:paperBump(),bumpScale:1.2,envMapIntensity:env});
  const ribW=new T.MeshStandardMaterial({color:lin('#f4f2ee'),roughness:.4,envMapIntensity:.6*env});
  function giftBox(w,h,d){const gb=new T.Group();const bx=new T.Mesh(new T.BoxGeometry(w,h,d),paper);bx.position.y=h/2;bx.castShadow=bx.receiveShadow=true;gb.add(bx);
    const t=.016,e=.003;/* ruban : une bande verticale tout autour + une horizontale tout autour */
    const add=(ww,hh,dd,x,y,z)=>{const m=new T.Mesh(new T.BoxGeometry(ww,hh,dd),ribW);m.position.set(x,y,z);gb.add(m)};
    add(t,h+e*2,d+e*2,0,h/2,0);add(w+e*2,h+e*2,t,0,h/2,0);add(w+e*2,t,d+e*2,0,h*.62,0);
    /* nœud frisé sur l'avant, au croisement : des boucles de bolduc en spirale */
    const pom=new T.Group();pom.position.set(0,h*.62,d/2+.012);gb.add(pom);
    for(let i=0;i<30;i++){const a=r()*6.28,len=.05+r()*.07,pts=[];const turns=2+r()*2.5,rc=.008+r()*.006;
      const dir=new T.Vector3(Math.cos(a),Math.sin(a)*.8-.25,r()*.4);dir.normalize();const s1=new T.Vector3(-dir.y,dir.x,0).normalize(),s2=new T.Vector3().crossVectors(dir,s1);
      for(let j=0;j<=36;j++){const t=j/36,th=t*turns*6.28,p=dir.clone().multiplyScalar(t*len).addScaledVector(s1,Math.cos(th)*rc*(1-.3*t)).addScaledVector(s2,Math.sin(th)*rc*(1-.3*t));pts.push(p)}
      pom.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),60,.003,5),ribW))}
    /* bolduc qui pend sur l'avant */
    for(let i=0;i<4;i++){const pts=[],x0=(r()-.5)*.03,turns=3+r()*2;for(let j=0;j<=30;j++){const t=j/30,th=t*turns*6.28;pts.push(new T.Vector3(x0+Math.cos(th)*.008,-t*(.08+r()*.0),Math.sin(th)*.008+.004))}
      const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),50,.002,4),ribW);pom.add(m)}
    return gb}
  const gifts=new T.Group();g.add(gifts);
  const GL=o.gifts||[[.40,.34,.34,-.62,.30,.25],[.34,.42,.30,-.18,.62,-.08],[.36,.30,.34,.30,.58,.12],[.36,.33,.32,.62,.18,-.3],[.30,.38,.30,-.45,-.28,.9],[.34,.28,.32,.48,-.45,-.7]];
  for(const[w,h,d,x,z,ry]of GL){const b=giftBox(w,h,d);b.position.set(x,0,z);b.rotation.y=ry;gifts.add(b)}

  /* ---------- animation : légère respiration de la guirlande (pas de clignotement) ---------- */
  function update(t){glowMat.opacity=.8+.06*Math.sin(t*1.3)}
  return{group:g,update,height:H,radius:RB,lightAt:new T.Vector3(0,H*.45,0)}
};
window.Sapin=Sapin;
})();
