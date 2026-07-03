// index.js - Main initialization and entry point
// This file loads all modules and starts the application

(function() {
  'use strict';

  // Initialize the application
  const tryBuild = () => {
    if (document.getElementById('modern-custom-layout')) return;
    let attempts = 0;
    const poll = () => {
      const nav = document.querySelector('#left,#menu,#navigatie,td.left,div.left,nav,#sidebar,#hoofdmenu');
      if (nav || attempts++ > 10) Layout.buildLayout(); 
      else setTimeout(poll, 500);
    };
    poll();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { 
      Utils.uS(); 
      tryBuild(); 
    });
  } else { 
    Utils.uS(); 
    tryBuild(); 
  }
})();
