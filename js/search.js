(function(){
  "use strict";
  window.LifeLinkSearch={
    debounce(fn,wait=180){let timer;return function(...args){clearTimeout(timer);timer=setTimeout(()=>fn.apply(this,args),wait);};},
    params(){return new URLSearchParams(location.search);}
  };
})();
