(function () {
  "use strict";

  function initReveal() {
    const items=document.querySelectorAll(".reveal");
    if(!("IntersectionObserver" in window)){items.forEach(el=>el.classList.add("visible"));return;}
    const observer=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(entry.isIntersecting){entry.target.classList.add("visible");observer.unobserve(entry.target);}
      });
    },{threshold:.12});
    items.forEach(el=>observer.observe(el));
  }

  function initCounters(){
    document.querySelectorAll("[data-count]").forEach(el=>{
      const target=Number(el.dataset.count),suffix=el.dataset.suffix||"",duration=1600;
      if(!("IntersectionObserver" in window)){el.textContent=target.toLocaleString()+suffix;return;}
      const observer=new IntersectionObserver(entries=>{
        if(!entries[0].isIntersecting)return;
        const start=performance.now();
        function tick(now){
          const p=Math.min((now-start)/duration,1),ease=1-Math.pow(1-p,3);
          el.textContent=Math.floor(target*ease).toLocaleString()+suffix;
          if(p<1)requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);observer.disconnect();
      },{threshold:.5});
      observer.observe(el);
    });
  }

  function initHeadline(){
    document.querySelectorAll("[data-reveal-headline]").forEach(el=>{
      const words=el.textContent.trim().split(/\s+/);el.textContent="";
      words.forEach((word,i)=>{
        const span=document.createElement("span");span.className="headline-word";
        span.textContent=word;
        span.style.animationDelay=(i*.09)+"s";el.append(span);
      });
    });
  }

  function initTilt(){
    const drop=document.querySelector(".blood-drop-3d");
    if(!drop||!matchMedia("(pointer:fine)").matches||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    drop.addEventListener("mousemove",e=>{
      const r=drop.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      drop.style.transform=`rotate(45deg) rotateX(${-y*10}deg) rotateY(${x*10}deg) scale(1.02)`;
    });
    drop.addEventListener("mouseleave",()=>drop.style.transform="");
  }

  function initParticles(){
    const canvas=document.getElementById("particleCanvas");
    if(!canvas||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const ctx=canvas.getContext("2d");
    let particles=[],width=0,height=0,frame=0;
    function resize(){const r=canvas.getBoundingClientRect();width=canvas.width=r.width*devicePixelRatio;height=canvas.height=r.height*devicePixelRatio;ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);}
    function make(){return{x:Math.random()*canvas.clientWidth,y:canvas.clientHeight+20,r:2+Math.random()*5,v:.15+Math.random()*.45,a:.08+Math.random()*.18};}
    resize();particles=Array.from({length:24},make);
    function draw(){
      ctx.clearRect(0,0,canvas.clientWidth,canvas.clientHeight);
      particles.forEach(p=>{
        p.y-=p.v;p.x+=Math.sin((frame+p.y)/40)*.12;
        ctx.globalAlpha=p.a;ctx.fillStyle="#d90429";
        ctx.beginPath();ctx.moveTo(p.x,p.y-p.r);ctx.bezierCurveTo(p.x+p.r,p.y,p.x+p.r,p.y+p.r,p.x,p.y+p.r*1.8);ctx.bezierCurveTo(p.x-p.r,p.y+p.r,p.x-p.r,p.y,p.x,p.y-p.r);ctx.fill();
        if(p.y<-20)Object.assign(p,make(),{y:canvas.clientHeight+20});
      });
      frame++;requestAnimationFrame(draw);
    }
    window.addEventListener("resize",resize,{passive:true});draw();
  }

  function initCursor(){
    if(!matchMedia("(pointer:fine)").matches)return;
    const glow=document.createElement("div");glow.className="cursor-glow";document.body.append(glow);
    let x=-300,y=-300;
    document.addEventListener("mousemove",e=>{x=e.clientX;y=e.clientY;glow.style.left=x+"px";glow.style.top=y+"px";},{passive:true});
  }

  function initParallax(){
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const visual=document.querySelector("[data-parallax]");
    if(!visual)return;
    window.addEventListener("scroll",()=>{visual.style.transform=`translateY(${Math.min(window.scrollY*.08,30)}px)`},{passive:true});
  }

  window.LifeLinkAnimations={initReveal,initCounters,initHeadline,initTilt,initParticles,initCursor,initParallax};
})();
