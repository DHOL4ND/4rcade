/* DHØL ARCADE v1.2.1 — shared navigation & header search */
document.addEventListener("DOMContentLoaded",()=>{
  const menu=document.querySelector(".menu"),nav=document.querySelector(".header nav");
  if(menu&&nav){
    menu.setAttribute("aria-label","Open navigation");
    menu.setAttribute("aria-expanded","false");
    menu.addEventListener("click",()=>{
      const open=nav.classList.toggle("mobile-open");
      menu.setAttribute("aria-expanded",String(open));
      menu.textContent=open?"✕":"☰";
    });
    nav.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>{
      nav.classList.remove("mobile-open");menu.setAttribute("aria-expanded","false");menu.textContent="☰";
    }));
  }

  const themeBtn=document.getElementById("theme-toggle");
  const applyTheme=theme=>{
    const mode=theme==="light"?"light":"dark";
    document.documentElement.dataset.theme=mode;
    try{localStorage.setItem("dhol_theme",mode)}catch{}
    const metaTheme=document.querySelector('meta[name="theme-color"]');
    if(metaTheme)metaTheme.setAttribute("content",mode==="light"?"#f4f5ff":"#080b29");
    if(themeBtn){
      const isLight=mode==="light";
      themeBtn.textContent=isLight?"☾ DARK":"☀ LIGHT";
      themeBtn.setAttribute("aria-pressed",String(isLight));
      themeBtn.setAttribute("aria-label",isLight?"Switch to dark neon theme":"Switch to light neon theme");
    }
  };
  let savedTheme="dark";
  try{savedTheme=localStorage.getItem("dhol_theme")||document.documentElement.dataset.theme||"dark"}catch{}
  applyTheme(savedTheme);
  if(themeBtn){
    themeBtn.addEventListener("click",()=>{
      const next=document.documentElement.dataset.theme==="light"?"dark":"light";
      applyTheme(next);
    });
  }

  const form=document.querySelector(".header-search");
  const input=document.getElementById("game-search");
  const clearBtn=document.querySelector(".search-clear");
  const resultsEl=document.getElementById("search-results");
  if(!form||!input)return;

  // Prevent active game key listeners from hijacking typing in the search bar.
  ["keydown","keyup","keypress"].forEach(type=>{
    input.addEventListener(type,e=>{
      e.stopPropagation();
      if(e.key==="Escape"){
        if(input.value){
          input.value="";
          input.dispatchEvent(new Event("input",{bubbles:true}));
        }else{
          if(resultsEl)resultsEl.hidden=true;
          input.blur();
        }
      }
    });
  });

  // On games.html, games.js directly filters #library.
  if(document.getElementById("library")){
    form.addEventListener("submit",e=>e.preventDefault());
    return;
  }

  const FALLBACK_FILES=[
    "break-void.js","bubble.js","color.js","croak.js","forest.js",
    "neon.js","orbit-core.js","runner.js","sky.js","snake.js","turbo.js"
  ];
  let gamesCache=null;

  const esc=v=>String(v)
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");

  async function loadAllGames(){
    if(gamesCache)return gamesCache;
    let files=FALLBACK_FILES;
    try{
      const res=await fetch("/api/games",{cache:"no-store"});
      if(res.ok){
        const data=await res.json();
        if(Array.isArray(data.files)&&data.files.length)files=data.files;
      }
    }catch{}
    const loaded=[];
    for(const file of files){
      try{
        const mod=await import(`./games/${encodeURIComponent(file)}`);
        if(mod.gameInfo?.id&&mod.gameInfo?.title)loaded.push(mod.gameInfo);
      }catch{}
    }
    gamesCache=loaded;
    return loaded;
  }

  function filterTrendingCards(query){
    const cards=document.querySelectorAll(".game-cards .game-card");
    if(!cards.length)return;
    const q=query.trim().toLowerCase();
    cards.forEach(card=>{
      const title=card.querySelector("h3")?.textContent||"";
      const genre=card.querySelector("p")?.textContent||"";
      const match=!q||title.toLowerCase().includes(q)||genre.toLowerCase().includes(q);
      card.style.display=match?"":"none";
    });
  }

  async function renderDropdown(){
    if(!resultsEl)return;
    const q=input.value.trim().toLowerCase();
    if(clearBtn)clearBtn.hidden=!q;
    filterTrendingCards(q);

    if(!q){
      resultsEl.hidden=true;
      resultsEl.innerHTML="";
      return;
    }

    const games=await loadAllGames();
    if(input.value.trim().toLowerCase()!==q)return;
    const matches=games.filter(g=>{
      const text=[g.name,g.title,g.category,g.description].filter(Boolean).join(" ").toLowerCase();
      return text.includes(q);
    });

    if(!matches.length){
      resultsEl.innerHTML=`<div class="search-result-empty">NO GAMES MATCH "${esc(input.value.trim().toUpperCase())}"</div>`;
    }else{
      resultsEl.innerHTML=matches.slice(0,8).map(g=>`
        <a class="search-result-item" href="game.html?game=${encodeURIComponent(g.id)}">
          <span class="search-result-title">${esc(g.name||g.title)}</span>
          <span class="search-result-genre">${esc(g.category||"arcade")}</span>
        </a>
      `).join("");
    }
    resultsEl.hidden=false;
  }

  input.addEventListener("input",renderDropdown);
  input.addEventListener("focus",()=>{if(input.value.trim())renderDropdown();});

  if(clearBtn){
    clearBtn.addEventListener("click",()=>{
      input.value="";
      renderDropdown();
      input.focus();
    });
  }

  document.addEventListener("click",e=>{
    if(resultsEl&&!form.contains(e.target))resultsEl.hidden=true;
  });
});
