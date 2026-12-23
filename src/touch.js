const portrait = matchMedia("(orientation: portrait)");
export const mobile = navigator.maxTouchPoints > 0 && (
  /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  navigator.platform === "MacIntel" || matchMedia("(pointer: coarse) and (hover: none)").matches
);
export const blocked = () => mobile && portrait.matches;
if (mobile) {
  document.documentElement.classList.add("mobile");
  for (const name of ["contextmenu","selectstart","dragstart","gesturestart"]) {
    document.addEventListener(name,e=>e.preventDefault(),{passive:false});
  }
}

export function touchControls(avatar) {
  const panel = document.getElementById("controls");
  let horizontal=0, vertical=0;
  const resetters=[];
  function bind(id, apply) {
    const el=document.getElementById(id);
    const knob=el.firstElementChild;
    let owner=null, cx, cy, radius;
    function move(e) {
      if (owner!==e.pointerId || !knob) return;
      const dx=e.clientX-cx, dy=e.clientY-cy;
      const distance=Math.hypot(dx,dy);
      const x=dx/(distance||1), y=dy/(distance||1);
      const travel=Math.min(radius,distance);
      knob.style.transform=`translate3d(${x*travel}px,${y*travel}px,0)`;
      const amount=Math.max(0,(travel/radius-.09)/.91);
      apply(x*amount,y*amount);
    }
    function reset() {
      owner=null;
      el.classList.remove("held");
      if (knob) {
        knob.style.transform="";
        apply(0,0);
      }
    }
    resetters.push(reset);
    el.addEventListener("pointerdown", e=>{
      e.preventDefault();
      if (blocked() || owner!==null) return;
      owner=e.pointerId;
      el.setPointerCapture(owner);
      el.classList.add("held");
      if (!knob) return apply();
      const rect=el.getBoundingClientRect();
      cx=rect.left+rect.width/2;
      cy=rect.top+rect.height/2;
      radius=rect.width*.26;
      move(e);
    });
    el.addEventListener("pointermove",move);
    for (const name of ["pointerup","pointercancel","lostpointercapture"]) {
      el.addEventListener(name,e=>{if(owner===e.pointerId) reset()});
    }
  }
  bind("move-stick",(x,y)=>{
    avatar.stick(x,-y);
    if(Math.hypot(x,y)>.91)avatar.input.add("ShiftLeft");else avatar.input.delete("ShiftLeft");
  });
  bind("look-stick",(x,y)=>{horizontal=x*Math.abs(x);vertical=y*Math.abs(y)});
  bind("jump-bar",()=>avatar.jump());
  function clear() {
    for (const reset of resetters) reset();
    avatar.release();
  }
  window.addEventListener("blur",clear);
  window.addEventListener("resize",clear);
  document.addEventListener("visibilitychange",clear);
  portrait.addEventListener("change",clear);
  panel.hidden=false;
  const update=dt=>avatar.look(horizontal*2.55*dt,vertical*1.65*dt);
  update.clear=clear;
  return update;
}
