import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import { Send, Mic, Music2, Sparkles, RotateCcw, Volume2, VolumeX, Settings, User, Maximize2 } from 'lucide-react';
import './styles.css';

const actions = [
  { id:'wave', emoji:'👋', label:'Winken' },
  { id:'dance', emoji:'🎵', label:'Tanzen' },
  { id:'idle', emoji:'✨', label:'Chillen' },
  { id:'jump', emoji:'⬆', label:'Springen' },
];

function makeAvatar() {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color:0xf1bda4, roughness:.7 });
  const cloth = new THREE.MeshStandardMaterial({ color:0xb6b7d8, roughness:.55 });
  const dark = new THREE.MeshStandardMaterial({ color:0x231a20, roughness:.8 });
  const shadowMat = new THREE.MeshStandardMaterial({ color:0x352f38, roughness:.8 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.42,.72,8,16), cloth); body.position.y=1.65; body.castShadow=true; g.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.12,.13,.18,16),skin); neck.position.y=2.35; g.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.48,32,24),skin); head.position.y=2.86; head.scale.set(.88,1.05,.9); head.castShadow=true; g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(.51,32,24,0,Math.PI*2,0,Math.PI*.58),dark); hair.position.set(0,3.02,-.03); hair.scale.set(.92,1.08,.94); g.add(hair);
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(.53,32,24),dark); hairBack.position.set(0,2.82,-.16); hairBack.scale.set(.95,.96,.46); g.add(hairBack);

  const eyeMat=new THREE.MeshBasicMaterial({color:0x17151c});
  [-.16,.16].forEach(x=>{ const eye=new THREE.Mesh(new THREE.SphereGeometry(.035,12,8),eyeMat); eye.position.set(x,2.88,.425); g.add(eye); });
  const smile=new THREE.Mesh(new THREE.TorusGeometry(.09,.012,8,16,Math.PI),new THREE.MeshBasicMaterial({color:0x8d4e56})); smile.position.set(0,2.67,.43); smile.rotation.z=Math.PI; g.add(smile);

  const armGeo=new THREE.CapsuleGeometry(.09,.62,6,10);
  const leftArm=new THREE.Mesh(armGeo,skin); leftArm.position.set(-.55,1.72,0); leftArm.rotation.z=.12; leftArm.castShadow=true; g.add(leftArm);
  const rightArm=new THREE.Mesh(armGeo,skin); rightArm.position.set(.55,1.72,0); rightArm.rotation.z=-.12; rightArm.castShadow=true; g.add(rightArm);
  const legGeo=new THREE.CapsuleGeometry(.14,.72,6,10);
  const leftLeg=new THREE.Mesh(legGeo,shadowMat); leftLeg.position.set(-.25,.72,0); leftLeg.castShadow=true; g.add(leftLeg);
  const rightLeg=new THREE.Mesh(legGeo,shadowMat); rightLeg.position.set(.25,.72,0); rightLeg.castShadow=true; g.add(rightLeg);
  g.userData={leftArm,rightArm,leftLeg,rightLeg,head};
  return g;
}

function Scene({ action, setActing }) {
  const ref=useRef(null);
  const state=useRef({action:'idle'});
  useEffect(()=>{ state.current.action=action; setActing(action !== 'idle'); },[action,setActing]);
  useEffect(()=>{
    const el=ref.current;
    const scene=new THREE.Scene(); scene.background=new THREE.Color(0xc9ced6);
    scene.fog=new THREE.Fog(0xc9ced6,7,12);
    const camera=new THREE.PerspectiveCamera(32,el.clientWidth/el.clientHeight,.1,100); camera.position.set(0,2.25,6.4); camera.lookAt(0,1.8,0);
    const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(el.clientWidth,el.clientHeight); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; el.appendChild(renderer.domElement);
    const hemi=new THREE.HemisphereLight(0xffffff,0x8d91a1,2.2); scene.add(hemi);
    const sun=new THREE.DirectionalLight(0xfff5e8,3.2); sun.position.set(-3,7,5); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(30,30),new THREE.MeshStandardMaterial({color:0xb7bbc4,roughness:.9})); floor.rotation.x=-Math.PI/2; floor.position.y=.18; floor.receiveShadow=true; scene.add(floor);
    const back=new THREE.Mesh(new THREE.PlaneGeometry(30,12),new THREE.MeshStandardMaterial({color:0xdde0df,roughness:.9})); back.position.set(0,5,-4); scene.add(back);
    // Soft architectural details
    for(let i=-3;i<=3;i++){ const p=new THREE.Mesh(new THREE.BoxGeometry(.035,5,.035),new THREE.MeshStandardMaterial({color:0xc2c4c8})); p.position.set(i*1.7,2.68,-3.94); scene.add(p); }
    const avatar=makeAvatar(); scene.add(avatar);
    let raf,t=0;
    const clock=new THREE.Clock();
    function animate(){ raf=requestAnimationFrame(animate); const dt=clock.getDelta(); t+=dt; const a=state.current.action; const {leftArm,rightArm,leftLeg,rightLeg,head}=avatar.userData;
      avatar.position.y=a==='jump'?Math.abs(Math.sin(t*2.8))*-.0:0;
      leftArm.rotation.z=.12; rightArm.rotation.z=-.12; leftArm.rotation.x=0; rightArm.rotation.x=0; leftLeg.rotation.x=0; rightLeg.rotation.x=0; head.rotation.z=0;
      if(a==='wave'){ rightArm.rotation.z=-2.65; rightArm.rotation.x=.15; head.rotation.z=-.03; }
      if(a==='dance'){ avatar.rotation.y=Math.sin(t*2.5)*.28; leftArm.rotation.z=.5+Math.sin(t*4)*.3; rightArm.rotation.z=-.5-Math.sin(t*4)*.3; leftLeg.rotation.x=Math.sin(t*4)*.18; rightLeg.rotation.x=-Math.sin(t*4)*.18; }
      if(a==='jump'){ avatar.position.y=Math.abs(Math.sin(t*3))*1.05; leftLeg.rotation.x=-.45; rightLeg.rotation.x=.45; leftArm.rotation.z=.35; rightArm.rotation.z=-.35; }
      if(a==='idle'){ avatar.rotation.y=Math.sin(t*.35)*.12; head.rotation.y=Math.sin(t*.7)*.08; leftArm.rotation.z=.12+Math.sin(t*1.2)*.01; }
      renderer.render(scene,camera);
    } animate();
    const resize=()=>{camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight)}; window.addEventListener('resize',resize);
    return()=>{cancelAnimationFrame(raf);window.removeEventListener('resize',resize);renderer.dispose();el.removeChild(renderer.domElement)};
  },[]);
  return <div className="scene" ref={ref}/>;
}

function App(){
  const [action,setAction]=useState('idle'); const [acting,setActing]=useState(false); const [muted,setMuted]=useState(false);
  const [messages,setMessages]=useState([{role:'nova',text:'Hey! Ich bin Nova. Sag mir einfach, was ich tun soll ✨'}]);
  const [input,setInput]=useState('');
  function run(text){
    const s=text.toLowerCase(); let next='idle'; let reply='Gern, ich bleibe entspannt und höre dir zu.';
    if(/wink|hallo|bye|tschüss/.test(s)){next='wave';reply='Hallo! Ich winke dir zu 👋';}
    else if(/tanz|musik|dance/.test(s)){next='dance';reply='Los geht’s – ich tanze für dich! 🎵';}
    else if(/spring|hüp/.test(s)){next='jump';reply='Na gut, einmal hoch!';}
    else if(/setz|chill|ruh|idle/.test(s)){next='idle';reply='Ich entspanne mich.';}
    setAction(next); setMessages(m=>[...m,{role:'user',text},{role:'nova',text:reply}]); setInput('');
  }
  function submit(e){e.preventDefault(); if(input.trim())run(input.trim())}
  function reset(){setAction('idle');setMessages([{role:'nova',text:'Hey! Ich bin Nova. Sag mir einfach, was ich tun soll ✨'}])}
  return <div className="app">
    <aside className="rail"><div className="brand"><Sparkles size={18}/></div><button className="railBtn active"><User size={19}/></button><button className="railBtn"><Music2 size={19}/></button><button className="railBtn"><Settings size={19}/></button></aside>
    <main className="stageWrap">
      <header><div><div className="statusDot"/><strong>NOVA</strong><span>ONLINE</span></div><div className="headerActions"><button onClick={()=>setMuted(!muted)}>{muted?<VolumeX size={18}/>:<Volume2 size={18}/>}</button><button><Maximize2 size={17}/></button></div></header>
      <section className="stage"><Scene action={action} setActing={setActing}/><div className="nameplate"><span>NOVA</span><small>{acting?'IN AKTION':'BEREIT'}</small></div></section>
      <nav className="actions">{actions.map(a=><button key={a.id} className={action===a.id?'selected':''} onClick={()=>run(a.label)}><b>{a.emoji}</b><span>{a.label}</span></button>)}</nav>
    </main>
    <aside className="chat">
      <div className="chatHead"><div><strong>Mit NOVA chatten</strong><small><i/> Verbunden</small></div><button onClick={reset} title="Zurücksetzen"><RotateCcw size={16}/></button></div>
      <div className="messages">{messages.map((m,i)=><div className={`msg ${m.role}`} key={i}>{m.role==='nova'&&<div className="avatarMini">N</div>}<div className="bubble">{m.text}</div></div>)}</div>
      <form onSubmit={submit} className="composer"><button type="button" className="mic"><Mic size={18}/></button><input value={input} onChange={e=>setInput(e.target.value)} placeholder="Nachricht an Nova…"/><button className="send"><Send size={17}/></button></form>
    </aside>
  </div>
}
createRoot(document.getElementById('root')).render(<App/>);
