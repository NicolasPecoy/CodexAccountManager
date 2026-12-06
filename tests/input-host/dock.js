for(const button of document.querySelectorAll('[data-profile]'))button.addEventListener('click',()=>window.probe.switch(button.dataset.profile));
