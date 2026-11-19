/** Inlined in the document head: applies a stored theme before first paint so it never flashes. */
export const THEME_KEY = "meno-theme";
export const THEME_BOOT = `(function(){try{var t=localStorage.getItem('${THEME_KEY}');if(t==='dark'||t==='light'){var d=document.documentElement;d.dataset.theme=t;d.style.colorScheme=t}}catch(e){}})()`;
