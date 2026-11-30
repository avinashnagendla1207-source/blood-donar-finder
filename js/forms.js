(function(){
  "use strict";
  window.LifeLinkForms={
    required(form){let valid=true;form.querySelectorAll("[required]").forEach(el=>{
      const field=el.closest(".field")||el.parentElement,validEl=el.value.trim();
      field.classList.toggle("error",!validEl);el.setAttribute("aria-invalid",String(!validEl));
      const error=field.querySelector(".field-error");
      if(error)error.textContent=!validEl?"This field is required.":"";
      if(!validEl)valid=false;
    });return valid;},
    phone(value){return /^\d{10}$/.test(value.replace(/[^0-9]/g,""));},
    email(value){return !value||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);},
    save(key,value){const old=JSON.parse(localStorage.getItem(key)||"[]");old.push(value);localStorage.setItem(key,JSON.stringify(old));}
  };
})();
